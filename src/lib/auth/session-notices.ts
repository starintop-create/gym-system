const MEMBER_CREATE_RELOGIN_KEY = 'gym-system-member-create-relogin'

export function markMemberCreateReloginRequired() {
  window.sessionStorage.setItem(MEMBER_CREATE_RELOGIN_KEY, 'true')
}

export function hasMemberCreateReloginNotice() {
  return window.sessionStorage.getItem(MEMBER_CREATE_RELOGIN_KEY) === 'true'
}

export function clearMemberCreateReloginNotice() {
  window.sessionStorage.removeItem(MEMBER_CREATE_RELOGIN_KEY)
}
