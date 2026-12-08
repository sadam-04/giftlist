export type User = {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
};

export type Item = {
    id: number;
    name: string;
    description: string;
    url: string;
    price: string | null;
    // claim fields are omitted by the API on the viewer's own lists
    is_claimable: boolean;
    is_claimed?: boolean;
    claimed_by?: User | null;
};

// each user has exactly one list, so a list is just a user plus their items
export type WishList = User & {
    items: Item[];
};