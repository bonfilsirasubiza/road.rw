import api from './client'

/** Group chat (community chat) API. */

export async function listGroupChats() {
  const { data } = await api.get('/group-chats')
  return Array.isArray(data) ? data : []
}

export async function createGroupChat(body) {
  const { data } = await api.post('/api/group-chats', body)
  return data
}

export async function joinGroupChat(groupId) {
  const { data } = await api.post(`/api/group-chats/${groupId}/join`)
  return data
}

export async function leaveGroupChat(groupId) {
  const { data } = await api.post(`/api/group-chats/${groupId}/leave`)
  return data
}

export async function listGroupChatMembers(groupId) {
  const { data } = await api.get(`/api/group-chats/${groupId}/members`)
  return Array.isArray(data) ? data : []
}

export async function listGroupChatMessages(groupId) {
  const { data } = await api.get(`/api/group-chats/${groupId}/messages`)
  return Array.isArray(data) ? data : []
}

export async function sendGroupChatMessage(groupId, content) {
  const { data } = await api.post(`/api/group-chats/${groupId}/messages`, { content })
  return data
}
