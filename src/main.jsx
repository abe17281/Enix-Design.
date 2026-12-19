import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence } from 'framer-motion';
import homeMarkup from './index-markup.html?raw';
import adminMarkup from './admin-markup.html?raw';
import galleryMarkup from './gallery-markup.html?raw';
import './react-shell.css';

const scripts = {
  home: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','/config.js','/supabase-client.js','https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js','https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js','/script.js'],
  admin: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','/config.js','/supabase-client.js','/admin.js'],
  gallery: ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','/config.js','/supabase-client.js','/gallery.js']
};
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const old = document.querySelector(`script[data-enix="${src}"]`);
    if (old) old.remove();
    const s = document.createElement('script'); s.src = src; s.async = false; s.dataset.enix = src;
    s.onload = resolve; s.onerror = () => reject(new Error(`Could not load ${src}`)); document.body.appendChild(s);
  });
}
function LegacyPage({ page, markup }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      try { for (const src of scripts[page]) await loadScript(src); if (active) setReady(true); }
      catch (e) { console.error(e); if (active) setReady(true); }
    })();
    return () => { active = false; };
  }, [page]);
  return <><div className="react-page-content" dangerouslySetInnerHTML={{ __html: markup }} />{!ready && page !== 'home' && <div className="react-loading" role="status">Loading Enix Design…</div>}</>;
}
function App() {
  const page = useMemo(() => location.pathname.endsWith('/admin.html') ? 'admin' : location.pathname.endsWith('/gallery.html') ? 'gallery' : 'home', []);
  const markup = page === 'admin' ? adminMarkup : page === 'gallery' ? galleryMarkup : homeMarkup;
  useEffect(() => { document.body.classList.toggle('admin-body', page === 'admin'); document.documentElement.dataset.app = 'react'; }, [page]);
  return <AnimatePresence mode="wait"><motion.div key={page} className={`app-shell app-${page}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }}><LegacyPage page={page} markup={markup}/></motion.div></AnimatePresence>;
}

createRoot(document.getElementById('root')).render(<App />);
