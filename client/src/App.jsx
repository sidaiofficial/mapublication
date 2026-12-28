import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';

import { HomePage } from './pages/HomePage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { CategoriesPage } from './pages/CategoriesPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { JournalDetailPage } from './pages/JournalDetailPage.jsx';
import { SecureReaderPage } from './pages/SecureReaderPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
import { PolicyPage } from './pages/PolicyPage.jsx';
import { BooksPage, BookDetailPage } from './pages/BooksPage.jsx';
import { AuthorsPage } from './pages/AuthorsPage.jsx';
import { CartPage, WishlistPage, OrdersPage } from './pages/CartWishlistPages.jsx';
import { PublishPage, ManuscriptPage, BulkOrderPage } from './pages/PublishPages.jsx';
import { BlogPage, EventsPage, FaqPage } from './pages/CommunityPages.jsx';

export default function App() {
  return (
    <Routes>
      {/* Fullscreen Protected Reader */}
      <Route
        path="/reader/:slug"
        element={
          <ProtectedRoute>
            <SecureReaderPage />
          </ProtectedRoute>
        }
      />

      {/* Standard Editorial Layout Routes */}
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              {/* Core Journal Platform */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/journals" element={<LibraryPage />} />
              <Route path="/journals/:slug" element={<JournalDetailPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/categories/:slug" element={<CategoriesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/policy/:type" element={<PolicyPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signin" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/signup" element={<RegisterPage />} />

              {/* Migrated Bookstore & Publishing Routes */}
              <Route path="/books" element={<BooksPage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route
                path="/featured"
                element={<BooksPage presetFilter="featured" heading="Featured Books" subtitle="Selected featured titles from the sample catalog." />}
              />
              <Route
                path="/best-sellers"
                element={<BooksPage presetFilter="best-seller" heading="Best Selling Books" subtitle="Popular titles highlighted in the sample catalog." />}
              />
              <Route
                path="/new-arrivals"
                element={<BooksPage presetFilter="new-arrival" heading="New Arrivals" subtitle="Recent additions to the Maa Akshara sample bookstore." />}
              />
              <Route path="/books/category/:category" element={<BooksPage />} />
              <Route path="/authors" element={<AuthorsPage />} />
              <Route path="/authors/:id" element={<AuthorsPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/publish" element={<PublishPage />} />
              <Route path="/publish/manuscript" element={<ManuscriptPage />} />
              <Route path="/publish/bulk-order" element={<BulkOrderPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/faq" element={<FaqPage />} />

              {/* Protected Dashboards */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />

              {/* Legacy .html Bookmark Redirects */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/about.html" element={<Navigate to="/about" replace />} />
              <Route path="/journals.html" element={<Navigate to="/journals" replace />} />
              <Route path="/category-journals.html" element={<Navigate to="/journals" replace />} />
              <Route path="/libra-tech-world.html" element={<Navigate to="/journals/libra-tech-world-vol-2-issue-1-2026" replace />} />
              <Route path="/categories.html" element={<Navigate to="/categories" replace />} />
              <Route path="/category-education.html" element={<Navigate to="/books/category/education" replace />} />
              <Route path="/category-research.html" element={<Navigate to="/books/category/research" replace />} />
              <Route path="/category-literature.html" element={<Navigate to="/books/category/literature" replace />} />
              <Route path="/category-reference.html" element={<Navigate to="/books/category/reference" replace />} />
              <Route path="/category-resource-material.html" element={<Navigate to="/books/category/resource-material" replace />} />
              <Route path="/books.html" element={<Navigate to="/books" replace />} />
              <Route path="/featured.html" element={<Navigate to="/featured" replace />} />
              <Route path="/best-sellers.html" element={<Navigate to="/best-sellers" replace />} />
              <Route path="/new-arrivals.html" element={<Navigate to="/new-arrivals" replace />} />
              <Route path="/authors.html" element={<Navigate to="/authors" replace />} />
              <Route path="/cart.html" element={<Navigate to="/cart" replace />} />
              <Route path="/wishlist.html" element={<Navigate to="/wishlist" replace />} />
              <Route path="/orders.html" element={<Navigate to="/orders" replace />} />
              <Route path="/library.html" element={<Navigate to="/dashboard" replace />} />
              <Route path="/login.html" element={<Navigate to="/login" replace />} />
              <Route path="/publish.html" element={<Navigate to="/publish" replace />} />
              <Route path="/manuscript.html" element={<Navigate to="/publish/manuscript" replace />} />
              <Route path="/bulk-order.html" element={<Navigate to="/publish/bulk-order" replace />} />
              <Route path="/blog.html" element={<Navigate to="/blog" replace />} />
              <Route path="/publishing-knowledge.html" element={<Navigate to="/blog/publishing-knowledge" replace />} />
              <Route path="/events.html" element={<Navigate to="/events" replace />} />
              <Route path="/faq.html" element={<Navigate to="/faq" replace />} />
              <Route path="/contact.html" element={<Navigate to="/contact" replace />} />
              <Route path="/privacy-policy.html" element={<Navigate to="/policy/privacy" replace />} />
              <Route path="/terms.html" element={<Navigate to="/policy/terms" replace />} />
              <Route path="/shipping-policy.html" element={<Navigate to="/policy/shipping" replace />} />
              <Route path="/refund-policy.html" element={<Navigate to="/policy/refund" replace />} />
              <Route path="/copyright-policy.html" element={<Navigate to="/policy/copyright" replace />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}
