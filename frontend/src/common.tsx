import type { User } from "./types"

export function displayName(user: User) {
    const full = `${user.first_name} ${user.last_name}`.trim();
    return full || user.username;
}