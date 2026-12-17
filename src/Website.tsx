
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
      content = <App />;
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
