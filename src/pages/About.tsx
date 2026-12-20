export default function About() {
  return (
    <section className="max-w-3xl mx-auto my-10 px-5 py-6 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 leading-relaxed font-sans">
      <h1 className="text-2xl font-bold text-gray-50 mb-3">About Us</h1>
      <p className="mb-4">
        Welcome to <strong className="text-amber-400">Pro Calculator</strong> (Calculator Global), your reliable, free online 14-digit business and tax calculator. Our platform is built to help shopkeepers, accountants, students, small business owners, and everyday users perform fast, accurate calculations directly inside any modern web browser.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">Our Mission</h2>
      <p className="mb-4">
        Many basic web calculators lack the specialized keys needed for real-world retail billing and tax accounting. Our mission is to recreate the speed, precision, and familiarity of a physical 14-digit desktop business calculator—accessible anytime on mobile or desktop without requiring downloads, installations, or account sign-ups.
      </p>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">What We Offer</h2>
      <ul className="list-disc pl-5 space-y-1.5 mb-4">
        <li>
          <strong className="text-amber-400">Dedicated Business Keys:</strong> Built-in TAX+, TAX-, MU (Mark-Up), GT (Grand Total), RECHECK, and Memory functions.
        </li>
        <li>
          <strong className="text-amber-400">Clean &amp; Distraction-Free Interface:</strong> Large 14-digit display with 3-digit comma formatting, sound feedback, and calculator theme options.
        </li>
        <li>
          <strong className="text-amber-400">Privacy-First Calculation:</strong> All math operations run locally in your browser; we do not store your personal financial figures.
        </li>
      </ul>

      <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">Get in Touch</h2>
      <p>
              <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">Get in Touch</h2>
      <p>
        We continuously improve Pro Calculator based on user feedback. If you find a bug, want to suggest a new feature, or have general questions, please visit our{" "}
        <a
          href="#/contact"
          className="text-amber-400 underline hover:text-amber-300"
        >
          Contact Us
        </a>{" "}
        page.
      </p>
      </p>
    </section>
  );
}
