export interface SessionUser {
  id: string
  email: string
  name: string | null
  avatar: string | null
  role: 'user' | 'superadmin'
  username: string
}
export interface GoogleProfile {
  sub: string
  email: string
  name?: string
  picture?: string
}