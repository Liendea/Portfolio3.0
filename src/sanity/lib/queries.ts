import { defineQuery } from 'next-sanity'

const image = `{..., asset->{_id, url, metadata{lqip, dimensions}}}`

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
  name, email, locations, socials, navItems, footerCtaKicker, footerCta, seoTitle, seoDescription,
  logo${image}, logoLight${image}, "logoSvgUrl": logoSvg.asset->url
}`)

// Image or video: videos resolve their file URL and poster, images keep the usual projection.
const media = `{
  _type == "videoWithPoster" => {_type, _key, alt, "url": video.asset->url, poster${image}},
  _type != "videoWithPoster" => ${image}
}`

const testimonial = `_id, quote, name, role, company, photo${image}`

const projectCard = `_id, title, "slug": slug.current, year, disciplines, scope, coverImage${image}`

export const homePageQuery = defineQuery(`*[_type == "homePage"][0]{
  heroName, heroRole, heroIntro, heroWordmark, heroImage${image}, aboutTeaser, labs,
  heroSequence[]{_key, word, image${image}, "project": project->title},
  featuredProjects[]->{${projectCard}},
  "testimonials": *[_type == "testimonial" && showOnHome == true] | order(order asc){${testimonial}}
}`)

export const projectsQuery = defineQuery(`*[_type == "project" && defined(slug.current)] | order(order asc, year desc){${projectCard}}`)

export const projectSlugsQuery = defineQuery(`*[_type == "project" && defined(slug.current)].slug.current`)

export const projectQuery = defineQuery(`*[_type == "project" && slug.current == $slug][0]{
  ${projectCard}, label, intro, scope, stack, role, context, links, heroIsDark,
  heroImage${image},
  gallery[]{_key, layout, images[]${media}},
  statement, designToCode{design[]${media}, build[]${media}},
  "testimonial": *[_type == "testimonial" && project._ref == ^._id] | order(order asc)[0]{${testimonial}},
  "next": coalesce(
    *[_type == "project" && defined(slug.current) && order > ^.order] | order(order asc)[0]{${projectCard}},
    *[_type == "project" && defined(slug.current)] | order(order asc)[0]{${projectCard}}
  )
}`)

export const aboutPageQuery = defineQuery(`*[_type == "aboutPage"][0]{
  heading, kicker, positioning, lookingFor, techGroups, storyLabel, story,
  githubUsername, labCaption, portrait${image}, "cvUrl": cv.asset->url
}`)

export const contactPageQuery = defineQuery(`*[_type == "contactPage"][0]{
  heading, kicker, directNote, steps, successHeading, successText
}`)
