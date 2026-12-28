/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['bcryptjs', 'razorpay', 'pdf-lib'],
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    config.resolve.alias.encoding = false;
    return config;
  },
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/about.html', destination: '/about', permanent: true },
      { source: '/journals.html', destination: '/journals', permanent: true },
      { source: '/category-journals.html', destination: '/journals', permanent: true },
      { source: '/libra-tech-world.html', destination: '/journals/libra-tech-world-vol-2-issue-1-2026', permanent: true },
      { source: '/categories.html', destination: '/categories', permanent: true },
      { source: '/category-education.html', destination: '/books/category/education', permanent: true },
      { source: '/category-research.html', destination: '/books/category/research', permanent: true },
      { source: '/category-literature.html', destination: '/books/category/literature', permanent: true },
      { source: '/category-reference.html', destination: '/books/category/reference', permanent: true },
      { source: '/category-resource-material.html', destination: '/books/category/resource-material', permanent: true },
      { source: '/books.html', destination: '/books', permanent: true },
      { source: '/featured.html', destination: '/featured', permanent: true },
      { source: '/best-sellers.html', destination: '/best-sellers', permanent: true },
      { source: '/new-arrivals.html', destination: '/new-arrivals', permanent: true },
      { source: '/authors.html', destination: '/authors', permanent: true },
      { source: '/cart.html', destination: '/cart', permanent: true },
      { source: '/wishlist.html', destination: '/wishlist', permanent: true },
      { source: '/orders.html', destination: '/orders', permanent: true },
      { source: '/library.html', destination: '/dashboard', permanent: true },
      { source: '/login.html', destination: '/login', permanent: true },
      { source: '/publish.html', destination: '/publish', permanent: true },
      { source: '/manuscript.html', destination: '/publish/manuscript', permanent: true },
      { source: '/bulk-order.html', destination: '/publish/bulk-order', permanent: true },
      { source: '/blog.html', destination: '/blog', permanent: true },
      { source: '/publishing-knowledge.html', destination: '/blog/publishing-knowledge', permanent: true },
      { source: '/events.html', destination: '/events', permanent: true },
      { source: '/faq.html', destination: '/faq', permanent: true },
      { source: '/contact.html', destination: '/contact', permanent: true },
      { source: '/privacy-policy.html', destination: '/policy/privacy', permanent: true },
      { source: '/terms.html', destination: '/policy/terms', permanent: true },
      { source: '/shipping-policy.html', destination: '/policy/shipping', permanent: true },
      { source: '/refund-policy.html', destination: '/policy/refund', permanent: true },
      { source: '/copyright-policy.html', destination: '/policy/copyright', permanent: true },
    ];
  },
};

export default nextConfig;
