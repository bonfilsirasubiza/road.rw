import api from './client'

let inflight

/**
 * Fetches the public landing snapshot (real aggregate stats + featured
 * moments). The result is cached for the lifetime of the page so the hero,
 * about and moments sections share a single request.
 */
export function fetchLanding() {
  if (!inflight) {
    inflight = api
      .get('/public/landing')
      .then((res) => res.data)
      .catch((error) => {
        inflight = undefined
        throw error
      })
  }
  return inflight
}

let cmsInflight

/**
 * SuperAdmin-managed public CMS payload: hero images, copy slides, FAQs,
 * chatbot prompts, community activities and contact settings. Cached for the
 * page lifetime, like the landing snapshot, because the hero, FAQ, chatbot and
 * community sections all read from it.
 */
export function fetchPublicCms() {
  if (!cmsInflight) {
    cmsInflight = api
      .get('/public/cms')
      .then((res) => res.data || {})
      .catch((error) => {
        cmsInflight = undefined
        throw error
      })
  }
  return cmsInflight
}

/** Leave a message for the support team from the public contact form/chatbot. */
export function submitSupportMessage(payload) {
  return api.post('/public/support-messages', payload).then((res) => res.data)
}

/** Ask the landing-page chatbot a question (managed prompts + published FAQs). */
export function askLandingChatbot(question) {
  return api.post('/public/chatbot/answer', { question }).then((res) => res.data)
}
