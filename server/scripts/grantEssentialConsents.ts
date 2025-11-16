import { db } from '../db';
import { users, consentPurposes, userConsents } from '../../shared/schema';
import { eq, and, isNull } from 'drizzle-orm';

/**
 * Grant "Essential Services" consent to all existing users who don't have it.
 * 
 * Essential Services is a required consent for platform functionality.
 * Since the legal basis is "contract" (using the platform implies consent),
 * this retroactive grant is appropriate for existing users.
 */
async function grantEssentialConsents() {
  console.log('Starting Essential Services consent migration...');
  
  try {
    // Get the Essential Services consent purpose
    const [essentialPurpose] = await db
      .select()
      .from(consentPurposes)
      .where(eq(consentPurposes.code, 'essential'));

    if (!essentialPurpose) {
      throw new Error('Essential Services consent purpose not found');
    }

    console.log(`Found Essential Services purpose (ID: ${essentialPurpose.id})`);

    // Get all users
    const allUsers = await db.select({ id: users.id }).from(users);
    console.log(`Found ${allUsers.length} total users`);

    let granted = 0;
    let skipped = 0;

    for (const user of allUsers) {
      // Check if user already has Essential Services consent
      const [existingConsent] = await db
        .select()
        .from(userConsents)
        .where(and(
          eq(userConsents.userId, user.id),
          eq(userConsents.purposeId, essentialPurpose.id),
          isNull(userConsents.withdrawnAt)
        ));

      if (existingConsent) {
        skipped++;
        continue;
      }

      // Grant Essential Services consent (implicit, since it's required for platform use)
      await db.insert(userConsents).values({
        userId: user.id,
        purposeId: essentialPurpose.id,
        consentGiven: true,
        consentMethod: 'implicit', // Implicit consent via platform usage
        ipAddress: null,
        userAgent: 'Retroactive Essential Services Consent Script',
        expiresAt: null, // Essential services consent doesn't expire
      });

      granted++;

      if (granted % 10 === 0) {
        console.log(`Progress: ${granted} consents granted, ${skipped} skipped`);
      }
    }

    console.log(`\n✅ Migration complete!`);
    console.log(`   - ${granted} Essential Services consents granted`);
    console.log(`   - ${skipped} users already had consent`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run the script
grantEssentialConsents()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
