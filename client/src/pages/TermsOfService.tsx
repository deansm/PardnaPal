import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function TermsOfService() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/")}
            data-testid="button-back-to-home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Terms of Service</h1>
        </div>

        <div className="text-sm text-muted-foreground">
          Effective Date: November 13, 2025 | Last Updated: November 13, 2025
        </div>

        <ScrollArea className="h-[600px] rounded-lg border p-6">
          <div className="space-y-6 prose prose-sm dark:prose-invert max-w-none">
            <section>
              <h2 className="text-xl font-semibold">1. Acceptance of Terms</h2>
              <p>
                By accessing and using Pardna ("the Service"), you agree to be bound by these Terms of Service 
                and all applicable laws and regulations. If you do not agree with any of these terms, you are 
                prohibited from using or accessing this service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">2. Description of Service</h2>
              <p>
                Pardna is a digital platform that facilitates Rotating Savings and Credit Associations (ROSCAs), 
                commonly known as "pardner" or "susu" groups. The service enables users to form groups where 
                members make regular contributions to a common fund, which is then distributed to members on a 
                rotating basis according to agreed-upon rules.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">3. Eligibility Requirements</h2>
              <p>To use Pardna, you must:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Be at least 18 years of age</li>
                <li>Have the legal capacity to enter into binding contracts</li>
                <li>Provide accurate, current, and complete information during registration</li>
                <li>Maintain the security of your account credentials</li>
                <li>Not use the service for any illegal or unauthorized purpose</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">4. Financial Responsibilities</h2>
              <p>
                <strong>IMPORTANT FINANCIAL DISCLAIMER:</strong> Participation in pardner groups involves 
                financial risk. By using this service:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>You acknowledge that Pardna is not a bank or financial institution</li>
                <li>Funds contributed to groups are not FDIC insured</li>
                <li>You understand that the success of a pardner group depends on all members fulfilling their obligations</li>
                <li>You accept full responsibility for your financial commitments to your groups</li>
                <li>You acknowledge that Pardna does not guarantee the performance of any group member</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">5. User Conduct</h2>
              <p>You agree not to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Use the service for money laundering, fraud, or any illegal financial activities</li>
                <li>Provide false, misleading, or fraudulent information</li>
                <li>Harass, abuse, or harm other users</li>
                <li>Attempt to manipulate or game the trust score system</li>
                <li>Create multiple accounts to circumvent restrictions</li>
                <li>Use automated systems or bots to interact with the service</li>
                <li>Violate any applicable local, state, national, or international law</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">6. Anti-Money Laundering (AML) Policy</h2>
              <p>
                Pardna is committed to preventing money laundering and terrorist financing. We reserve the right to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Monitor transactions for suspicious activity</li>
                <li>Request additional verification for large transactions (over $10,000)</li>
                <li>Report suspicious activities to relevant authorities</li>
                <li>Suspend or terminate accounts involved in suspicious activities</li>
                <li>Cooperate with law enforcement agencies when required</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">7. Privacy and Data Protection</h2>
              <p>
                Your use of our service is also governed by our Privacy Policy. By using Pardna, you consent 
                to the collection, use, and sharing of your information as described in our Privacy Policy.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">8. Dispute Resolution</h2>
              <p>
                While Pardna provides the platform for pardner groups, we do not mediate financial disputes 
                between members. Groups are expected to resolve disputes internally according to their agreed-upon 
                rules. However, we may provide dispute history information to help groups make informed decisions.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">9. Limitation of Liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, PARDNA SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, 
                SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, 
                USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM YOUR USE OF THE SERVICE.
              </p>
              <p>
                Pardna is not responsible for any financial losses resulting from:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Members defaulting on their contributions</li>
                <li>Disputes between group members</li>
                <li>Changes in group membership or structure</li>
                <li>Technical issues or service interruptions</li>
                <li>Unauthorized access to your account</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">10. Account Termination</h2>
              <p>
                We reserve the right to suspend or terminate your account at any time for violations of these 
                terms or for any other reason at our sole discretion. You may also delete your account at any 
                time through the account settings, subject to completing any outstanding group obligations.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">11. Modifications to Terms</h2>
              <p>
                We reserve the right to modify these terms at any time. We will notify users of any material 
                changes via email or through the service. Your continued use of the service after such modifications 
                constitutes acceptance of the updated terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">12. Governing Law</h2>
              <p>
                These Terms of Service are governed by and construed in accordance with the laws of the jurisdiction 
                in which Pardna operates, without regard to its conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">13. Contact Information</h2>
              <p>
                For questions about these Terms of Service, please contact us at:
              </p>
              <p>
                Email: legal@pardna.app<br />
                Support: support@pardna.app
              </p>
            </section>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}