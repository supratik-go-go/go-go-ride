// People whose reviews this phone hides ("Block" on a review). Kept only on this phone.
const KEY = 'gogo.blockedPeople'

export function blockedPeople() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function save(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    // Storage full or blocked: they stay hidden until the page is left.
  }
  return ids
}

export const blockPerson = (id) => save([...new Set([...blockedPeople(), id])])
export const unblockPeople = (ids) => save(blockedPeople().filter((x) => !ids.includes(x)))
