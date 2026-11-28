import type { components } from '@/api/schema'

/**
 * Re-export of the OpenAPI generated schemas, grouped under a single domain-facing alias.
 * Components must import these types instead of reaching into `schema.d.ts` directly.
 */
export type ApiSchemas = components['schemas']

export type AuthContext = ApiSchemas['AuthContext']
export type CsrfToken = ApiSchemas['CsrfToken']
export type MenuNode = ApiSchemas['MenuNode']
export type User = ApiSchemas['User']
export type UserDetail = ApiSchemas['UserDetail']
export type Role = ApiSchemas['Role']
export type RoleDetail = ApiSchemas['RoleDetail']
export type RoleBrief = ApiSchemas['RoleBrief']
export type RolePermissionSummary = ApiSchemas['RolePermissionSummary']
export type RolePermissionDetail = ApiSchemas['RolePermissionDetail']
export type Permission = ApiSchemas['Permission']
export type PermissionBrief = ApiSchemas['PermissionBrief']
export type Product = ApiSchemas['Product']
export type UserAccess = ApiSchemas['UserAccess']
export type DashboardSummary = ApiSchemas['DashboardSummary']
export type BulkDeleteResult = ApiSchemas['BulkDeleteResult']
export type ErrorResponse = ApiSchemas['ErrorResponse']

export type LoginRequest = ApiSchemas['LoginDto']
export type UpdateProfileRequest = ApiSchemas['UpdateProfileDto']
export type ChangePasswordRequest = ApiSchemas['ChangePasswordDto']
export type CreateProductRequest = ApiSchemas['CreateProductDto']
export type UpdateProductRequest = ApiSchemas['UpdateProductDto']
export type CreateUserRequest = ApiSchemas['CreateUserDto']
export type UpdateUserRequest = ApiSchemas['UpdateUserDto']
export type CreateRoleRequest = ApiSchemas['CreateRoleDto']
export type UpdateRoleRequest = ApiSchemas['UpdateRoleDto']
export type CreatePermissionRequest = ApiSchemas['CreatePermissionDto']
export type UpdatePermissionRequest = ApiSchemas['UpdatePermissionDto']
export type SetUserAccessRequest = ApiSchemas['SetUserAccessDto']
export type CreateMenuRequest = ApiSchemas['CreateMenuDto']
export type UpdateMenuRequest = ApiSchemas['UpdateMenuDto']

export type ApiErrorCode = NonNullable<ErrorResponse['code']>

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export type FilterOperator =
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals'
  | 'in'
  | 'notIn'
  | 'blank'
  | 'notBlank'
  | 'between'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'

export interface TableFilter {
  id: string
  value: unknown
}

/**
 * Server-side table query contract shared across resource modules.
 */
export interface DataTableQuery {
  page: number
  per_page: PageSize
  search?: string
  sort?: string
  dir?: 'asc' | 'desc'
  filters?: TableFilter[]
}

export type PageSize = 10 | 20 | 50 | 100
