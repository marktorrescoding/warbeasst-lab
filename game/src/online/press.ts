// What the buttons mean that only a page with a server has.
export type OnlineDeed =
  | { readonly do: 'submit' } | { readonly do: 'cancel' } // whatever is being typed: the password, or a name for an animal
  | { readonly do: 'battle' } | { readonly do: 'shut' }
  | { readonly do: 'mine'; readonly key: string } | { readonly do: 'leaf'; readonly of: 'mine' | 'rivals'; readonly page: number }
  | { readonly do: 'rival'; readonly name: string }
  | { readonly do: 'computer' } | { readonly do: 'drop' }
  | { readonly do: 'accept' } | { readonly do: 'refuse' }
  | { readonly do: 'call' } // the animal picked gets a name
  | { readonly do: 'leave' };
