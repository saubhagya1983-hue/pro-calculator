export default function Privacy() {
  return (
    <section className="max-w-3xl mx-auto my-10 px-5 py-6 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 leading-relaxed font-sans">
      <h1 className="text-2xl font-bold text-gray-50 mb-3">Privacy Policy</h1>
      <p className="text-sm text-gray-400 mb-4">Last updated: December 2026</p>
      <p className="mb-4">
        At <strong className="text-amber-400">Pro Calculator</strong>, protecting your privacy is important to us. This Privacy Policy explains how information is handled when you visit and use our website.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">1. Calculator Data &amp; Local Processing</h2>
      <p className="mb-4">
        All calculations, tax rates, and memory values you enter into Pro Calculator are processed locally inside your web browser. We do not collect, transmit, or store your calculation history or financial figures on any external server.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">2. Cookies &amp; Local Storage</h2>
      <p className="mb-4">
        Our website may use your browser&apos;s local storage to remember simple preferences such as your custom tax rate, sound setting, or theme choice. We may also use standard cookies through third-party services (such as analytics or advertising partners) to improve site performance and user experience.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">3. Third-Party Advertising (Google AdSense)</h2>
      <p className="mb-4">
        We may display advertisements served by third-party vendors, including <strong className="text-amber-400">Google</strong>. Third-party vendors use cookies (such as the DoubleClick/DART cookie) to serve ads based on a user&apos;s prior visits to this website or other websites. Users may opt out of personalized advertising by visiting{" "}
        <a
          href="https://adssettings.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 underline hover:text-amber-300"
        >
          Google Ads Settings
        </a>.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">4. External Links</h2>
      <p className="mb-4">
        Our site may contain links to external websites. We are not responsible for the privacy practices or content of third-party websites.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">5. Contact Us</h2>
      <p>
        If you have any questions about this Privacy Policy, please contact us at{" "}
        <a
          href="mailto:saubhagya1983@gmail.com"
          className="text-amber-400 underline hover:text-amber-300"
        >
          your-email@example.com
        </a>.
      </p>
    </section>
  );
}
