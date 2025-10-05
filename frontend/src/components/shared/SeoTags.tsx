import React from 'react';
import { Helmet } from 'react-helmet';

interface SeoTagsProps {
  title: string;
  description?: string;
  image?: string;
  url: string;
  type?: string;
  keywords?: string;
}

const SeoTags: React.FC<SeoTagsProps> = ({ 
  title, 
  description, 
  image, 
  url, 
  type = 'article',
  keywords 
}) => {
  const siteName = 'FoodGenius';
  const defaultDescription = 'Discover delicious and sustainable recipes on FoodGenius';
  const finalDescription = description || defaultDescription;
  const defaultImage = `${window.location.origin}/AffordableMeals.png`;
  const finalImage = image || defaultImage;
  const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
  
  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{title} | {siteName}</title>
      <meta name="description" content={finalDescription} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={fullUrl} />

      {/* Open Graph Tags */}
      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={finalImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:locale" content="en_US" />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalImage} />
      <meta name="twitter:url" content={fullUrl} />
      
      {/* WhatsApp specific (uses Open Graph) */}
      <meta property="og:image:alt" content={title} />
      
      {/* Additional meta for better sharing */}
      <meta name="theme-color" content="#10b981" />
    </Helmet>
  );
};

export default SeoTags;
