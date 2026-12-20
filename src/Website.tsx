
import { useEffect, useState } from 'react';
import { App } from './App';
import About from './pages/About';
import Contact from './pages/Contact';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

export default function Website() {
  const [page, setPage] = useState(
    window.location.hash
  );

  useEffect(() => {
    const updatePage = () => {
      setPage(window.location.hash);
    };

    window.addEventListener('hashchange', updatePage);

    return () => {
      window.removeEventListener('hashchange', updatePage);
    };
  }, []);

  let content;

  switch (page) {
    case '#/about':
      content = <About />;
      break;
    case '#/contact':
      content = <Contact />;
      break;
    case '#/privacy':
      content = <Privacy />;
      break;
    case '#/terms':
      content = <Terms />;
      break;
    default:
          default:
      content = (
        <>
          <App />
          <section className="max-w-3xl mx-auto my-10 px-5 py-6 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 leading-relaxed font-sans">
            <h1 className="text-2xl font-bold text-gray-50 mb-3">
              Pro Calculator – Free Online 14-Digit Business &amp; Tax Calculator
            </h1>
            <p className="mb-4">
              <strong className="text-amber-400">Pro Calculator</strong> is a fast, accurate, and free online 14-digit business calculator designed for daily accounting, retail billing, tax calculations, and financial planning directly in your browser.
            </p>

            <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">
              Key Features
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-amber-400">14-Digit Display (3-DIG Formatting):</strong> Read large business figures clearly with automatic comma grouping.
              </li>
              <li>
                <strong className="text-amber-400">Smart Top Toolbar:</strong> Quick access to tax settings, sound toggle, and calculator display themes.
              </li>
              <li>
                <strong className="text-amber-400">Fast Entry Keys:</strong> Dedicated <strong className="text-amber-400">00</strong> and backspace keys for rapid billing and invoice entry.
              </li>
            </ul>

            <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">
              Business Functions Included
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-amber-400">TAX+ &amp; TAX-:</strong> Instantly add or remove tax rates from any base price or total amount.
              </li>
              <li>
                <strong className="text-amber-400">MU (Mark-Up):</strong> Calculate selling prices and profit margins quickly for retail and wholesale goods.
              </li>
              <li>
                <strong className="text-amber-400">GT (Grand Total):</strong> Automatically sum up results from multiple calculations with one tap.
              </li>
              <li>
                <strong className="text-amber-400">RECHECK:</strong> Review and verify your recent calculation steps to avoid billing errors.
              </li>
              <li>
                <strong className="text-amber-400">Memory Keys (M+, M-, MR, MC):</strong> Store, add, subtract, and recall intermediate figures effortlessly.
              </li>
            </ul>

            <h2 className="text-xl font-semibold text-gray-50 mt-6 mb-2">
              Frequently Asked Questions
            </h2>
            <p className="mb-3">
              <strong className="text-amber-400">Is Pro Calculator free to use?</strong>
              <br />
              Yes, it is completely free to use directly in your web browser with no downloads or sign-ups required.
            </p>
            <p>
              <strong className="text-amber-400">Can I change the default tax rate?</strong>
              <br />
              Yes, simply tap the Tax Rate button in the top toolbar to set your preferred percentage for TAX+ and TAX- calculations.
            </p>
          </section>
        </>
      );
  }

  return (
    <div>
      <nav className="flex flex-wrap justify-center gap-4 p-4 border-b">
        <a href="#/">Home</a>
        <a href="#/about">About Us</a>
        <a href="#/contact">Contact Us</a>
        <a href="#/privacy">Privacy Policy</a>
        <a href="#/terms">Terms & Conditions</a>
      </nav>

      {content}
    </div>
  );
}
