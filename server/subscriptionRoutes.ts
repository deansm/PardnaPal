import type { Express } from "express";
import Stripe from "stripe";
import { storage } from "./storage";
import { isAuthenticated } from "./replitAuth";
import { z } from "zod";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-11-20.acacia",
});

// Validation schemas
const createSubscriptionSchema = z.object({
  planId: z.number(),
});

const upgradeSubscriptionSchema = z.object({
  newPlanId: z.number(),
});

export function registerSubscriptionRoutes(app: Express) {
  // Get all subscription plans
  app.get("/api/subscriptions/plans", async (req, res) => {
    try {
      const plans = await storage.getSubscriptionPlans();
      res.json(plans);
    } catch (error: any) {
      console.error("Error fetching subscription plans:", error);
      res.status(500).json({ message: "Failed to fetch subscription plans" });
    }
  });

  // Get current user's subscription
  app.get("/api/subscriptions/current", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const subscription = await storage.getUserSubscription(userId);
      
      if (!subscription) {
        // User is on free plan by default
        const freePlan = await storage.getSubscriptionPlanByName("free");
        return res.json({
          subscription: null,
          plan: freePlan,
          status: "free"
        });
      }

      const plan = await storage.getSubscriptionPlanById(subscription.planId);
      res.json({
        subscription,
        plan,
        status: subscription.status
      });
    } catch (error: any) {
      console.error("Error fetching user subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  // Create a new subscription
  app.post("/api/subscriptions/create", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const body = createSubscriptionSchema.parse(req.body);
      const plan = await storage.getSubscriptionPlanById(body.planId);

      if (!plan) {
        return res.status(404).json({ message: "Plan not found" });
      }

      // Check if user already has a subscription
      const existing = await storage.getUserSubscription(userId);
      if (existing) {
        return res.status(400).json({ message: "User already has a subscription. Use upgrade endpoint." });
      }

      // For free plan, just create the subscription record
      if (plan.name === 'free') {
        const subscription = await storage.createUserSubscription({
          userId,
          planId: plan.id,
          status: 'active',
        });
        return res.json({ subscription, requiresPayment: false });
      }

      // For paid plans, create Stripe customer and subscription
      if (!plan.stripePriceId) {
        return res.status(400).json({ message: "Stripe price not configured for this plan" });
      }

      // Create or retrieve Stripe customer
      let stripeCustomerId = existing?.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          metadata: {
            userId: userId,
          },
        });
        stripeCustomerId = customer.id;
      }

      // Create Stripe subscription
      const stripeSubscription = await stripe.subscriptions.create({
        customer: stripeCustomerId,
        items: [{ price: plan.stripePriceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
        metadata: {
          userId: userId,
        },
      });

      const paymentIntent = (stripeSubscription.latest_invoice as any)?.payment_intent;

      // Create subscription record in our database
      const subscription = await storage.createUserSubscription({
        userId,
        planId: plan.id,
        stripeCustomerId,
        stripeSubscriptionId: stripeSubscription.id,
        status: 'active',
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
      });

      res.json({
        subscription,
        clientSecret: paymentIntent?.client_secret,
        requiresPayment: true
      });
    } catch (error: any) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: error.message || "Failed to create subscription" });
    }
  });

  // Upgrade subscription to a new plan
  app.post("/api/subscriptions/upgrade", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const body = upgradeSubscriptionSchema.parse(req.body);

      const currentSubscription = await storage.getUserSubscription(userId);
      if (!currentSubscription) {
        return res.status(404).json({ message: "No active subscription found" });
      }

      const newPlan = await storage.getSubscriptionPlanById(body.newPlanId);
      if (!newPlan) {
        return res.status(404).json({ message: "Plan not found" });
      }

      // Handle upgrade/downgrade to free plan
      if (newPlan.name === 'free') {
        if (currentSubscription.stripeSubscriptionId) {
          // Cancel Stripe subscription
          await stripe.subscriptions.cancel(currentSubscription.stripeSubscriptionId);
        }
        
        await storage.updateUserSubscription(userId, {
          planId: newPlan.id,
          status: 'active',
          stripeSubscriptionId: null,
        });

        return res.json({ message: "Downgraded to free plan" });
      }

      // Handle upgrade to paid plan
      if (!newPlan.stripePriceId) {
        return res.status(400).json({ message: "Stripe price not configured for this plan" });
      }

      if (currentSubscription.stripeSubscriptionId) {
        // Update existing Stripe subscription
        const stripeSubscription = await stripe.subscriptions.update(
          currentSubscription.stripeSubscriptionId,
          {
            items: [{
              id: (await stripe.subscriptions.retrieve(currentSubscription.stripeSubscriptionId)).items.data[0].id,
              price: newPlan.stripePriceId,
            }],
            proration_behavior: 'create_prorations',
            metadata: {
              userId: userId,
            },
          }
        );

        await storage.updateUserSubscription(userId, {
          planId: newPlan.id,
          currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
          currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        });
      } else {
        // Create new Stripe subscription (upgrading from free)
        const user = await storage.getUser(userId);
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        const customer = await stripe.customers.create({
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
        });

        const stripeSubscription = await stripe.subscriptions.create({
          customer: customer.id,
          items: [{ price: newPlan.stripePriceId }],
          payment_behavior: 'default_incomplete',
          expand: ['latest_invoice.payment_intent'],
          metadata: {
            userId: userId,
          },
        });

        const paymentIntent = (stripeSubscription.latest_invoice as any)?.payment_intent;

        await storage.updateUserSubscription(userId, {
          planId: newPlan.id,
          stripeCustomerId: customer.id,
          stripeSubscriptionId: stripeSubscription.id,
          currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
          currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        });

        return res.json({
          clientSecret: paymentIntent?.client_secret,
          requiresPayment: true
        });
      }

      res.json({ message: "Subscription upgraded successfully" });
    } catch (error: any) {
      console.error("Error upgrading subscription:", error);
      res.status(500).json({ message: error.message || "Failed to upgrade subscription" });
    }
  });

  // Cancel subscription
  app.post("/api/subscriptions/cancel", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const subscription = await storage.getUserSubscription(userId);

      if (!subscription) {
        return res.status(404).json({ message: "No active subscription found" });
      }

      if (subscription.stripeSubscriptionId) {
        // Set to cancel at period end in Stripe
        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
          cancel_at_period_end: true,
        });
      }

      await storage.updateUserSubscription(userId, {
        cancelAtPeriodEnd: true,
      });

      res.json({ message: "Subscription will be cancelled at the end of the billing period" });
    } catch (error: any) {
      console.error("Error cancelling subscription:", error);
      res.status(500).json({ message: error.message || "Failed to cancel subscription" });
    }
  });

  // Stripe webhook handler for subscription events
  app.post("/api/webhooks/stripe", async (req, res) => {
    const sig = req.headers['stripe-signature'];
    
    if (!sig) {
      return res.status(400).send('Webhook signature missing');
    }

    try {
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || ''
      );

      // Handle subscription events
      switch (event.type) {
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
          try {
            const subscription = event.data.object as Stripe.Subscription;
            let userId = subscription.metadata?.userId;
            
            // Fallback: If metadata missing, lookup user by Stripe subscription ID
            if (!userId && subscription.id) {
              const userSub = await storage.getUserSubscriptionByStripeId(subscription.id);
              userId = userSub?.userId;
              
              // Backfill metadata for future events
              if (userId) {
                await stripe.subscriptions.update(subscription.id, {
                  metadata: { userId },
                });
              }
            }
            
            // Only update if we have a userId
            if (userId) {
              await storage.updateUserSubscription(
                userId,
                {
                  status: subscription.status as any,
                  currentPeriodStart: new Date(subscription.current_period_start * 1000),
                  currentPeriodEnd: new Date(subscription.current_period_end * 1000),
                }
              );
            } else {
              console.warn('subscription.updated/deleted event missing userId:', {
                subscriptionId: subscription.id,
                event: event.type,
              });
            }
          } catch (error) {
            console.error('Error handling subscription.updated/deleted:', error);
            // Don't throw - webhook should still return 200
          }
          break;
        
        case 'invoice.payment_succeeded':
          // Payment succeeded, subscription is active
          break;
        
        case 'invoice.payment_failed':
          // Payment failed, update subscription status and notify user
          const invoice = event.data.object as Stripe.Invoice;
          if (invoice.subscription && typeof invoice.subscription === 'string') {
            try {
              // Get userId from subscription metadata (with fallback to DB lookup)
              const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
              let userId = subscription.metadata.userId;
              
              // Fallback: If metadata missing, lookup user by Stripe subscription ID in our database
              if (!userId) {
                const userSub = await storage.getUserSubscriptionByStripeId(invoice.subscription as string);
                userId = userSub?.userId;
                
                // Backfill metadata on Stripe subscription for future events
                if (userId) {
                  await stripe.subscriptions.update(invoice.subscription as string, {
                    metadata: { userId },
                  });
                }
              }
              
              if (userId) {
                // Mark as past_due
                await storage.updateUserSubscription(
                  userId,
                  { status: 'past_due' }
                );
                
                // Create notification for user
                await storage.createNotification({
                  userId,
                  type: 'payment_failed',
                  title: 'Subscription Payment Failed',
                  message: `Your subscription payment of $${(invoice.amount_due / 100).toFixed(2)} failed. Please update your payment method to continue your subscription.`,
                  actionUrl: '/settings/subscription',
                  isRead: false,
                });
              }
            } catch (error) {
              console.error('Error handling invoice.payment_failed:', error);
              // Don't throw - webhook should still return 200
            }
          }
          break;
        
        case 'charge.failed':
          // Pardna group payment failed, notify user
          try {
            const charge = event.data.object as Stripe.Charge;
            const { userId, groupId, paymentId } = charge.metadata || {};
            
            // Strict validation: Ensure all required metadata is present
            if (!userId || !groupId || !paymentId) {
              console.warn('charge.failed event missing required metadata:', {
                userId: userId || 'MISSING',
                groupId: groupId || 'MISSING',
                paymentId: paymentId || 'MISSING',
                chargeId: charge.id,
              });
              // Return early - can't process without metadata, but don't throw
              break;
            }
            
            // Get group details for notification
            const group = await storage.getGroup(parseInt(groupId));
            const groupName = group?.name || 'your pardna group';
            
            // Create notification for user
            await storage.createNotification({
              userId,
              type: 'payment_failed',
              title: 'Payment Failed',
              message: `Your payment of $${(charge.amount / 100).toFixed(2)} for ${groupName} failed. Please try again or contact your banker.`,
              actionUrl: `/submit-payment/${paymentId}`,
              isRead: false,
            });
          } catch (error) {
            console.error('Error handling charge.failed:', error);
            // Don't throw - webhook should still return 200
          }
          break;
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error.message);
      return res.status(400).send(`Webhook Error: ${error.message}`);
    }
  });
}
