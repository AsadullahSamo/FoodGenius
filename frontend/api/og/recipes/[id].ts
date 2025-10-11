export const config = { runtime: 'edge' };

import { ImageResponse } from '@vercel/og';
import React from 'react';

const h = React.createElement;

function toAbsolute(url: string, origin: string) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${origin}${url}`;
  return `${origin}/${url}`;
}

function card({ title, description, img }: { title: string; description: string; img: string }) {
  return h(
    'div',
    {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'row' as const,
        background: '#ffffff',
        fontSize: 44,
        fontFamily: 'Arial, ui-sans-serif, system-ui',
      },
    },
    h('img', { src: img, width: 630, height: 630, style: { objectFit: 'cover' as const } }),
    h(
      'div',
      { style: { display: 'flex', flex: 1, padding: '40px', flexDirection: 'column' as const } },
      h('div', { style: { fontSize: 56, fontWeight: 800, color: '#111827', lineHeight: 1.2 } }, title),
      h('div', { style: { marginTop: 20, fontSize: 30, color: '#374151' } }, description),
      h('div', { style: { marginTop: 'auto', fontSize: 28, color: '#10b981' } }, 'AffordableMeals')
    )
  );
}

function fallbackCard({ title, description }: { title: string; description: string }) {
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
        textAlign: 'center' as const,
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

export default async function handler(req: Request) {
  try {
    const { pathname } = new URL(req.url);
    const id = pathname.split('/').pop();
    if (!id) return new Response('Missing id', { status: 400 });

    const siteOrigin = (process as any).env.SITE_ORIGIN || 'https://affordable-meals.vercel.app';
    const apiBase = (process as any).env.API_URL || 'https://affordablemeals.onrender.com/api';

    const res = await fetch(`${apiBase.replace(/\/$/, '')}/recipes/${id}`);
    if (!res.ok) {
      return new ImageResponse(fallbackCard({ title: 'AffordableMeals', description: 'Discover sustainable recipes' }), {
        width: 1200,
        height: 630,
      });
    }
    const data = await res.json();
    const recipe = (data?.data ?? data) as any;

    const title = recipe?.title ?? 'AffordableMeals';
    const description =
      recipe?.description ?? (recipe?.instructions ? String(recipe.instructions).slice(0, 100) + '…' : 'Delicious and sustainable.');
    const rawImg = recipe?.imageUrl ?? `${siteOrigin}/AffordableMeals.png`;
    const img = toAbsolute(rawImg, siteOrigin) ?? `${siteOrigin}/AffordableMeals.png`;

    return new ImageResponse(card({ title, description, img }), { width: 1200, height: 630 });
  } catch (e) {
    return new ImageResponse(fallbackCard({ title: 'AffordableMeals', description: 'Discover sustainable recipes' }), {
      width: 1200,
      height: 630,
    });
  }
}
