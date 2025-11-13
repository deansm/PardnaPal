import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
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
          <h1 className="text-3xl font-bold">Privacy Policy</h1>
        </div>

        <div className="text-sm text-muted-foreground">
          Effective Date: November 13, 2025 | Last Updated: November 13, 2025
        </div>

        <ScrollArea className="h-[600px] rounded-lg border p-6">
          <div className="space-y-6 prose prose-sm dark:prose-invert max-w-none">
            <section>
              <h2 className="text-xl font-semibold">1. Introduction</h2>
              <p>
                Pardna ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy 
                explains how we collect, use, disclose, and safeguard your information when you use our 
                pardner group management service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">2. Information We Collect</h2>
              
              <h3 className="text-lg font-semibold mt-4">Personal Information</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Name and contact information (email, phone number)</li>
                <li>Date of birth (for age verification)</li>
                <li>Government-issued ID (optional, for identity verification)</li>
                <li>Financial information related to pardner group participation</li>
                <li>Trust score and participation history</li>
                <li>Communications within groups</li>
              </ul>

              <h3 className="text-lg font-semibold mt-4">Automatically Collected Information</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>IP address and device information</li>
                <li>Browser type and operating system</li>
                <li>Usage patterns and interaction with the service</li>
                <li>Login history and security events</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">3. How We Use Your Information</h2>
              <p>We use your information to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide and maintain the pardner group service</li>
                <li>Process financial transactions within groups</li>
                <li>Calculate and display trust scores</li>
                <li>Send notifications about group activities</li>
                <li>Verify your identity and prevent fraud</li>
                <li>Comply with legal obligations and AML requirements</li>
                <li>Improve our services and develop new features</li>
                <li>Provide customer support</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">4. Legal Basis for Processing (GDPR)</h2>
              <p>We process your personal data based on:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Contract:</strong> To fulfill our service agreement with you</li>
                <li><strong>Legal Obligation:</strong> To comply with AML and financial regulations</li>
                <li><strong>Legitimate Interest:</strong> To prevent fraud and ensure platform security</li>
                <li><strong>Consent:</strong> For optional features like marketing communications</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">5. Data Sharing and Disclosure</h2>
              <p>We may share your information with:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Group Members:</strong> Your name, trust score, and participation status within your groups</li>
                <li><strong>Service Providers:</strong> Third-party services that help us operate (hosting, analytics, communications)</li>
                <li><strong>Legal Authorities:</strong> When required by law or to prevent illegal activities</li>
                <li><strong>Business Transfers:</strong> In case of merger, acquisition, or sale of assets</li>
              </ul>
              <p>
                We never sell your personal information to third parties.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">6. Data Security</h2>
              <p>We implement industry-standard security measures including:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AES-256-GCM encryption for sensitive data</li>
                <li>Secure session management and authentication</li>
                <li>Two-factor authentication (2FA) options</li>
                <li>Regular security audits and monitoring</li>
                <li>Immutable audit trails with hash chaining</li>
                <li>Secure data transmission using HTTPS</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">7. Your Privacy Rights</h2>
              
              <h3 className="text-lg font-semibold mt-4">Under GDPR (European Users)</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Access:</strong> Request a copy of your personal data</li>
                <li><strong>Rectification:</strong> Correct inaccurate personal data</li>
                <li><strong>Erasure:</strong> Request deletion of your personal data</li>
                <li><strong>Restriction:</strong> Limit processing of your data</li>
                <li><strong>Portability:</strong> Receive your data in a portable format</li>
                <li><strong>Objection:</strong> Object to certain processing activities</li>
                <li><strong>Automated Decision-Making:</strong> Opt-out of automated decisions</li>
              </ul>

              <h3 className="text-lg font-semibold mt-4">Under CCPA (California Users)</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Know:</strong> What personal information we collect and how it's used</li>
                <li><strong>Delete:</strong> Request deletion of your personal information</li>
                <li><strong>Opt-Out:</strong> Opt-out of the sale of personal information (we don't sell data)</li>
                <li><strong>Non-Discrimination:</strong> Equal service regardless of privacy choices</li>
              </ul>

              <p className="mt-4">
                To exercise these rights, visit Settings → Privacy in your account or contact us at privacy@pardna.app.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">8. Data Retention</h2>
              <p>
                We retain your personal data for as long as necessary to provide our services and comply with 
                legal obligations. Specifically:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Active account data: Retained while account is active</li>
                <li>Financial records: 7 years after last transaction (legal requirement)</li>
                <li>Security logs: 1 year for fraud prevention</li>
                <li>Deleted account data: Anonymized or deleted within 30 days</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold">9. Children's Privacy</h2>
              <p>
                Our service is not intended for anyone under 18 years of age. We do not knowingly collect 
                personal information from children under 18. If we learn we have collected information from 
                a child under 18, we will delete that information immediately.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">10. International Data Transfers</h2>
              <p>
                Your information may be transferred to and processed in countries other than your own. We ensure 
                appropriate safeguards are in place for such transfers, including Standard Contractual Clauses 
                approved by the European Commission.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">11. Cookie Policy</h2>
              <p>
                We use essential cookies for authentication and session management. You can control cookie 
                preferences through your browser settings. Disabling essential cookies may affect service functionality.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">12. Third-Party Links</h2>
              <p>
                Our service may contain links to third-party websites. We are not responsible for the privacy 
                practices of these external sites. We encourage you to review their privacy policies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">13. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy periodically. We will notify you of material changes via email 
                or through the service. Your continued use after changes constitutes acceptance of the updated policy.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">14. Data Protection Officer</h2>
              <p>
                For privacy-related inquiries or to exercise your rights, contact our Data Protection Officer:
              </p>
              <p>
                Email: dpo@pardna.app<br />
                Privacy Requests: privacy@pardna.app<br />
                General Support: support@pardna.app
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">15. Supervisory Authority</h2>
              <p>
                If you are not satisfied with our response to your privacy concerns, you have the right to lodge 
                a complaint with your local data protection supervisory authority.
              </p>
            </section>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}