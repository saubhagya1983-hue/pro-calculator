export default function Contact() {
  return (
    <section className="max-w-3xl mx-auto my-10 px-5 py-6 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 leading-relaxed font-sans">
      <h1 className="text-2xl font-bold text-gray-50 mb-3">Contact Us</h1>
      <p className="mb-4">
        Have a question about <strong className="text-amber-400">Pro Calculator</strong>, spotted a calculation issue, or want to suggest a new feature? We would love to hear from you.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">Email Support</h2>
      <p className="mb-4">
        For general inquiries, technical support, bug reports, or business/advertising questions, please reach out to us at:
        <br />
        <a
          href="mailto:your-email@example.com"
          className="text-amber-400 underline hover:text-amber-300"
        >
          your-saubhagya1983@gmail.com
        </a>
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">What to Include in Your Message</h2>
      <ul className="list-disc pl-5 space-y-1.5 mb-4">
        <li>
          <strong className="text-amber-400">For Bug Reports:</strong> Mention your device (mobile/desktop), browser name, and the exact button sequence that caused the issue.
        </li>
        <li>
          <strong className="text-amber-400">For Feature Requests:</strong> Briefly explain the calculator function or improvement you would like to see added.
        </li>
      </ul>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">Response Time</h2>
      <p>
        We typically review and respond to messages within <strong className="text-amber-400">2 to 3 business days</strong>.
      </p>
    </section>
  );
}
