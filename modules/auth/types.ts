export interface SessionUser {
  id: string
  email: string
  name: string | null
  avatar: string | null
}

export interface GoogleProfile {
  sub: string
  email: string
  name?: string
  picture?: string
}
