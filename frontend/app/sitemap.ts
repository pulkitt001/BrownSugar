import { MetadataRoute } from 'next'
import { supabase } from '@/lib/supabase'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Try to use environment variable, fallback to localhost for development
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  // Fetch all product slugs for dynamic routes
  const { data: products } = await supabase.from('products').select('slug, created_at')

  const productEntries: MetadataRoute.Sitemap = (products || []).map((product) => ({
    url: `${baseUrl}/product/${product.slug}`,
    lastModified: product.created_at || new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  // Fetch published blog slugs for /blogs/[slug]
  const now = new Date()
  const { data: blogs } = await supabase
    .from('blogs')
    .select('slug, visible_from, visible_till')
    .eq('is_published', true)

  const blogEntries: MetadataRoute.Sitemap = (blogs || [])
    .filter((blog) => {
      const from = blog.visible_from ? new Date(blog.visible_from) : null
      const till = blog.visible_till ? new Date(blog.visible_till) : null
      const visibleFrom = !from || from <= now
      const visibleTill = !till || till >= now
      return visibleFrom && visibleTill && !!blog.slug
    })
    .map((blog) => ({
      url: `${baseUrl}/blogs/${blog.slug}`,
      lastModified: blog.visible_from || new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

  return [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    ...productEntries,
    ...blogEntries,
  ]
}
