export const config = { runtime: 'edge' };
import { ImageResponse } from '@vercel/og';
import React from 'react';

const h = React.createElement;

function toAbsolute(url, origin) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${origin}${url}`;
  return `${origin}/${url}`;
}

function Card({ title, description, img }) {
  return h(
    'div',
    {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'row',
        background: '#ffffff',
        fontSize: 44,
        fontFamily: 'Arial, ui-sans-serif, system-ui',
      },
    },
    h('img', { src: img, width: 630, height: 630, style: { objectFit: 'cover' } }),
    h(
      'div',
      { style: { display: 'flex', flex: 1, padding: '40px', flexDirection: 'column' } },
      h('div', { style: { fontSize: 56, fontWeight: 800, color: '#111827', lineHeight: 1.2 } }, title),
      h('div', { style: { marginTop: 20, fontSize: 30, color: '#374151' } }, description),
      h('div', { style: { marginTop: 'auto', fontSize: 28, color: '#10b981' } }, 'AffordableMeals')
    )
  );
}

function FallbackCard({ title, description }) {
  return h(
    'div',
    {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        color: '#111827',
        fontSize: 48,
        padding: '60px',
        textAlign: 'center',
        fontFamily: 'Arial, ui-sans-serif, system-ui',
      },
    },
    h(
      'div',
      null,
      h('div', { style: { fontSize: 64, fontWeight: 800, marginBottom: 20 } }, title),
      h('div', { style: { fontSize: 36, color: '#374151' } }, description)
    )
  );
}

export default async function handler(req) {
  try {
    const { pathname } = new URL(req.url);
    const id = pathname.split('/').pop();
    if (!id) return new Response('Missing id', { status: 400 });

    const siteOrigin = process.env.SITE_ORIGIN || 'https://affordable-meals.vercel.app';
    const apiBase = process.env.API_URL || 'https://affordablemeals.onrender.com/api';

    let res = await fetch(`${apiBase.replace(/\/$/, '')}/recipes/${id}`);
    if (!res.ok) {
      // Retry after short delay for cold start backends
      await new Promise((r) => setTimeout(r, 1000));
      res = await fetch(`${apiBase.replace(/\/$/, '')}/recipes/${id}`);
    }
    if (!res.ok) {
      return new ImageResponse(
        React.createElement(FallbackCard, {
          title: 'AffordableMeals',
          description: 'Discover sustainable recipes',
        }),
        { width: 1200, height: 630 }
      );
    }
    const data = await res.json();
    const recipe = (data && (data.data || data.recipe || data)) || null;
    const title = (recipe && (recipe.title || 'AffordableMeals')) || 'AffordableMeals';
    const description =
      (recipe && recipe.description) ||
      (recipe && recipe.instructions ? String(recipe.instructions).slice(0, 100) + '…' : 'Delicious and sustainable.');
    const rawImg = (recipe && recipe.imageUrl) || `${siteOrigin}/AffordableMeals.png`;
    const img = toAbsolute(rawImg, siteOrigin) || `${siteOrigin}/AffordableMeals.png`;

    return new ImageResponse(
      React.createElement(Card, { title, description, img }),
      { width: 1200, height: 630 }
    );
  } catch (e) {
    return new ImageResponse(
      React.createElement(FallbackCard, {
        title: 'AffordableMeals',
        description: 'Discover sustainable recipes',
      }),
      { width: 1200, height: 630 }
    );
  }
}
