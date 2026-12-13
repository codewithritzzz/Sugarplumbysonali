import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartSidebar from './components/CartSidebar';
import { ScrollToTop, WhatsAppButton } from './components/FloatingButtons';
import Home from './pages/Home';
import Products from './pages/Products';
import Gallery from './pages/Gallery';
import Customize from './pages/Customize';
import About from './pages/About';
import Contact from './pages/Contact';
import Checkout from './pages/Checkout';
import NotFound from './pages/NotFound';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Terms from './pages/Terms';
import Cart from './pages/Cart';
import Payment from './pages/Payment';
import Wishlist from './components/Wishlist';
import ShopSync from './components/ShopSync';
import Account from './pages/Account';
import SiteExtras from './components/SiteExtras';
import { useThemeStore } from './store/cartStore';

function ThemeInitializer() {
  const { isDark } = useThemeStore();
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);
  return null;
}

function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function ScrollRestorer() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-cream-100 dark:bg-dark-900 transition-colors duration-300">
      <Navbar />
      <CartSidebar />
      <ScrollRestorer />
      <PageTransition>
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/customize" element={<Customize />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<div className="min-h-screen pt-24 px-4 max-w-2xl mx-auto dark:text-cream-100"><h1 className="font-playfair text-3xl mb-4">Wishlist</h1><Wishlist /></div>} />
            <Route path="/checkout/payment" element={<Payment />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/login" element={<Login />} />
            <Route path="/account/:tab?" element={<Account />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </PageTransition>
      <ShopSync />
      <Footer />
      <SiteExtras />
      <ScrollToTop />
      <WhatsAppButton />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeInitializer />
      <AppLayout />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1E1E1E',
            color: '#FAF6F0',
            border: '1px solid #C9A84C',
            borderRadius: '12px',
            fontFamily: 'Lato, sans-serif',
            fontSize: '14px',
          },
        }}
      />
    </BrowserRouter>
  );
}
