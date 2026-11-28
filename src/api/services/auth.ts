import type {
  AuthContext,
  ChangePasswordRequest,
  CsrfToken,
  LoginRequest,
  UpdateProfileRequest,
  User,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'

export async function getCsrf(): Promise<CsrfToken> {
  const result = await api.GET('/auth/csrf')
  return unwrap(result).data
}

export async function login(payload: LoginRequest): Promise<AuthContext> {
  const result = await api.POST('/auth/login', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function getMe(): Promise<AuthContext> {
  const result = await api.GET('/auth/me')
  return unwrap(result).data
}

export async function refresh(): Promise<AuthContext> {
  const result = await api.POST('/auth/refresh', {
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function logout(): Promise<void> {
  const result = await api.POST('/auth/logout', {
    params: mutationHeaderParams(),
  })
  unwrapVoid(result)
}

export async function updateProfile(
  payload: UpdateProfileRequest
): Promise<User> {
  const result = await api.PATCH('/auth/profile', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function changePassword(
  payload: ChangePasswordRequest
): Promise<void> {
  const result = await api.PUT('/auth/password', {
    body: payload,
    params: mutationHeaderParams(),
  })
  unwrapVoid(result)
}
