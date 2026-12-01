# Avatar library

48 avatars generated with an image model for this project. Every person, pet and brand is fictional, so they are safe to show in any mockup. Free to use under the repository licence.

![all avatars](avatars.png)

| category | ids |
|---|---|
| `person` | `woman-cafe-selfie`, `man-mountain-back`, `auntie-park`, `toddler-ball`, `couple-sunset`, `hiker`, `grandpa-tea`, `girl-flowers`, `businessman`, `hanfu-girl`, `boy-basketball`, `mom-baby`, `woman-car-sunglasses`, `man-fishing`, `graduates`, `photographer` |
| `pet` | `shiba`, `cat-sleeping`, `golden-puppy`, `corgi`, `rabbit`, `cat-window`, `pixel-cat` |
| `scenery` | `lotus`, `sakura`, `mountain-mist`, `sea`, `sunflowers`, `maple`, `latte`, `noodles`, `starry-tent`, `lighthouse` |
| `cartoon` | `cartoon-girl`, `cartoon-boy`, `panda`, `cloud`, `koi`, `anime-catgirl`, `line-bear` |
| `brand` | `brand-coffee`, `brand-gym`, `brand-books`, `brand-dental`, `brand-bakery`, `brand-leaf`, `brand-shop`, `brand-pet` |

## Using them

- `"avatar": "shiba"` (or `"lib:shiba"`): that avatar.
- `"avatar": "auto"`: a stable pick from everything except brands, seeded by the chat name, so the same name always gets the same face. This is also what you get when `avatar` is omitted.
- `"avatar": "auto:pet"` / `auto:person` / `auto:scenery` / `auto:cartoon` / `auto:brand`: stable pick from one category.
- Group avatars: `{"group": ["auntie-park", "grandpa-tea", "王", "李"]}`. Library ids are used as given; any other string gets a stable library photo, like real WeChat groups where tiles are member photos. Use `{"text": "王", "color": "#7aa5d2"}` items for lettered tiles.
- Your own image: any URL or `data:` URI.
- Lettered tile: `{"text": "林", "color": "#8b5e3c"}`.
