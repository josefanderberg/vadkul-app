// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.
// Tabellerna är avskrivna ur webbens apps/web/src/utils/brickaIcons.ts.
export const IKON_NAMN: readonly string[] = [
    'baby',
    'backpack',
    'basketball',
    'beer',
    'bike',
    'bird',
    'blocks',
    'book-marked',
    'book-open',
    'bowling',
    'brain',
    'candle',
    'chess-pawn',
    'church',
    'clapperboard',
    'coffee',
    'dancer',
    'dices',
    'disc',
    'disc-3',
    'drama',
    'dumbbell',
    'fish',
    'footprints',
    'gift',
    'goal',
    'graduation-cap',
    'guitar',
    'handshake',
    'headphones',
    'hockey',
    'landmark',
    'laptop',
    'library',
    'map',
    'martini',
    'mic-vocal',
    'mountain',
    'mountain-snow',
    'music',
    'music-2',
    'palette',
    'party-popper',
    'piano',
    'pingpong',
    'presentation',
    'runner',
    'scissors',
    'search',
    'shopping-bag',
    'skate',
    'snowflake',
    'soccer',
    'soup',
    'sparkles',
    'speech',
    'spool',
    'store',
    'tennis',
    'ticket',
    'tree-pine',
    'trees',
    'trophy',
    'users',
    'utensils',
    'waves',
    'wine',
    'wrench',
    'yoga'
];
/** Emoji (utan variantväljare och hudton) → ikon. Webbens EMOJI_ICON. */
export const EMOJI_IKON: Record<string, string> = {
    "🧸": "blocks",
    "🍼": "baby",
    "👶": "baby",
    "🎵": "music",
    "🎶": "music-2",
    "🎻": "music-2",
    "🎼": "music-2",
    "🎸": "guitar",
    "🎹": "piano",
    "🎤": "mic-vocal",
    "🎙": "mic-vocal",
    "🎧": "headphones",
    "🪩": "disc-3",
    "💿": "disc-3",
    "☕": "coffee",
    "🍽": "utensils",
    "🍴": "utensils",
    "🍲": "soup",
    "🍹": "martini",
    "🍸": "martini",
    "🍺": "beer",
    "🍻": "beer",
    "🍷": "wine",
    "🎬": "clapperboard",
    "🎥": "clapperboard",
    "🎭": "drama",
    "🎨": "palette",
    "🎄": "tree-pine",
    "🌲": "trees",
    "🌳": "trees",
    "🎅": "gift",
    "🎁": "gift",
    "🕯": "candle",
    "⛪": "church",
    "🙏": "church",
    "📖": "book-open",
    "📚": "library",
    "📘": "book-marked",
    "🎓": "graduation-cap",
    "🧑‍🏫": "presentation",
    "🧠": "brain",
    "🧑‍💻": "laptop",
    "💻": "laptop",
    "🗣": "speech",
    "💬": "speech",
    "✂": "scissors",
    "🧶": "spool",
    "🧵": "spool",
    "🛠": "wrench",
    "🔧": "wrench",
    "🏒": "hockey",
    "🏑": "hockey",
    "⚽": "soccer",
    "🥅": "goal",
    "🏀": "basketball",
    "🎾": "tennis",
    "🏓": "pingpong",
    "🎳": "bowling",
    "🥏": "disc",
    "🏃": "runner",
    "🧘": "yoga",
    "🏋": "dumbbell",
    "💪": "dumbbell",
    "🏊": "waves",
    "🚴": "bike",
    "🚲": "bike",
    "⛸": "skate",
    "🏆": "trophy",
    "💃": "dancer",
    "🕺": "dancer",
    "👯": "dancer",
    "👯‍♀": "dancer",
    "👯‍♂": "dancer",
    "🩰": "dancer",
    "⛷": "mountain-snow",
    "🎿": "mountain-snow",
    "🏂": "mountain-snow",
    "🛷": "snowflake",
    "❄": "snowflake",
    "🥾": "footprints",
    "🚶": "footprints",
    "🧗": "mountain",
    "⛰": "mountain",
    "🏔": "mountain",
    "🎒": "backpack",
    "🗺": "map",
    "🎣": "fish",
    "🐟": "fish",
    "🎉": "party-popper",
    "🥳": "party-popper",
    "🎲": "dices",
    "♟": "chess-pawn",
    "🫂": "users",
    "🧑‍🤝‍🧑": "users",
    "👥": "users",
    "🧓": "users",
    "🤝": "handshake",
    "🛍": "shopping-bag",
    "🏛": "landmark",
    "🕵": "search",
    "🔍": "search",
    "✨": "sparkles",
    "🎫": "ticket",
    "🎟": "ticket",
    "🐦": "bird",
    "🐦‍⬛": "bird",
    "🕊": "bird",
    "🦅": "bird",
    "🦆": "bird",
    "🦉": "bird",
    "🦢": "bird",
    "🪿": "bird",
    "🦜": "bird",
    "🦩": "bird",
    "🦚": "bird",
    "🐧": "bird",
    "🐔": "bird",
    "🐓": "bird",
    "🐤": "bird",
    "🐥": "bird",
    "🐣": "bird",
    "🦃": "bird"
};
/** Kategorins reservikon. Webbens CATEGORY_ICON. */
export const KATEGORI_IKON: Record<string, string> = {
    "music": "music",
    "stage": "drama",
    "art": "palette",
    "sport": "trophy",
    "food": "utensils",
    "market": "store",
    "party": "party-popper",
    "social": "users",
    "course": "graduation-cap",
    "family": "blocks",
    "other": "sparkles"
};
/** BRICKANS reservikon per kategori (webbens brickaIconName): null = ingen,
 *  emojin ritas (Marknad delar färg med de egna eventens gröna). */
export const BRICK_RESERVIKON: Record<string, string | null> = {
    "music": "music",
    "stage": "drama",
    "art": "palette",
    "sport": "trophy",
    "food": "utensils",
    "market": null,
    "party": "party-popper",
    "social": "users",
    "course": "graduation-cap",
    "family": "blocks",
    "other": "sparkles"
};
/** Ikonens lager: övre vänstra hörnet (x, y) i brickans ruta och cellen
 *  (ax, ay, w x h) i arket. vit + mask ligger i IKON_ARK (BRICK_RUTA),
 *  mask2x i IKON_ARK_2X (BRICK_RUTA_2X). */
type Cell = { x: number; y: number; ax: number; ay: number; w: number; h: number };
export const IKON_LÄGE: Record<string, { vit: Cell; mask: Cell; mask2x: Cell }> = {
    "baby": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 0,
            "ay": 0,
            "w": 61,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 62,
            "ay": 0,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 0,
            "ay": 0,
            "w": 111,
            "h": 101
        }
    },
    "backpack": {
        "vit": {
            "x": 78,
            "y": 60,
            "ax": 124,
            "ay": 0,
            "w": 52,
            "h": 62
        },
        "mask": {
            "x": 81,
            "y": 61,
            "ax": 186,
            "ay": 0,
            "w": 46,
            "h": 56
        },
        "mask2x": {
            "x": 162,
            "y": 123,
            "ax": 113,
            "ay": 0,
            "w": 91,
            "h": 111
        }
    },
    "basketball": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 248,
            "ay": 0,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 310,
            "ay": 0,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 226,
            "ay": 0,
            "w": 101,
            "h": 101
        }
    },
    "beer": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 372,
            "ay": 0,
            "w": 57,
            "h": 62
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 434,
            "ay": 0,
            "w": 51,
            "h": 56
        },
        "mask2x": {
            "x": 157,
            "y": 123,
            "ax": 339,
            "ay": 0,
            "w": 101,
            "h": 111
        }
    },
    "bike": {
        "vit": {
            "x": 73,
            "y": 65,
            "ax": 496,
            "ay": 0,
            "w": 62,
            "h": 54
        },
        "mask": {
            "x": 76,
            "y": 66,
            "ax": 558,
            "ay": 0,
            "w": 56,
            "h": 49
        },
        "mask2x": {
            "x": 152,
            "y": 133,
            "ax": 452,
            "ay": 0,
            "w": 111,
            "h": 96
        }
    },
    "bird": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 620,
            "ay": 0,
            "w": 62,
            "h": 57
        },
        "mask": {
            "x": 75,
            "y": 64,
            "ax": 682,
            "ay": 0,
            "w": 57,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 565,
            "ay": 0,
            "w": 111,
            "h": 101
        }
    },
    "blocks": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 0,
            "ay": 63,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 62,
            "ay": 63,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 678,
            "ay": 0,
            "w": 111,
            "h": 111
        }
    },
    "book-marked": {
        "vit": {
            "x": 78,
            "y": 60,
            "ax": 124,
            "ay": 63,
            "w": 52,
            "h": 62
        },
        "mask": {
            "x": 81,
            "y": 61,
            "ax": 186,
            "ay": 63,
            "w": 46,
            "h": 56
        },
        "mask2x": {
            "x": 162,
            "y": 123,
            "ax": 791,
            "ay": 0,
            "w": 91,
            "h": 111
        }
    },
    "book-open": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 248,
            "ay": 63,
            "w": 62,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 310,
            "ay": 63,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 904,
            "ay": 0,
            "w": 111,
            "h": 101
        }
    },
    "bowling": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 372,
            "ay": 63,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 434,
            "ay": 63,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 0,
            "ay": 114,
            "w": 101,
            "h": 101
        }
    },
    "brain": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 496,
            "ay": 63,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 75,
            "y": 61,
            "ax": 558,
            "ay": 63,
            "w": 57,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 113,
            "ay": 114,
            "w": 111,
            "h": 111
        }
    },
    "candle": {
        "vit": {
            "x": 84,
            "y": 61,
            "ax": 620,
            "ay": 63,
            "w": 39,
            "h": 58
        },
        "mask": {
            "x": 87,
            "y": 62,
            "ax": 682,
            "ay": 63,
            "w": 34,
            "h": 53
        },
        "mask2x": {
            "x": 174,
            "y": 125,
            "ax": 226,
            "ay": 114,
            "w": 67,
            "h": 104
        }
    },
    "chess-pawn": {
        "vit": {
            "x": 80,
            "y": 60,
            "ax": 0,
            "ay": 126,
            "w": 47,
            "h": 62
        },
        "mask": {
            "x": 83,
            "y": 61,
            "ax": 62,
            "ay": 126,
            "w": 41,
            "h": 56
        },
        "mask2x": {
            "x": 167,
            "y": 123,
            "ax": 339,
            "ay": 114,
            "w": 81,
            "h": 111
        }
    },
    "church": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 124,
            "ay": 126,
            "w": 62,
            "h": 59
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 186,
            "ay": 126,
            "w": 56,
            "h": 54
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 452,
            "ay": 114,
            "w": 111,
            "h": 106
        }
    },
    "clapperboard": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 248,
            "ay": 126,
            "w": 59,
            "h": 59
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 310,
            "ay": 126,
            "w": 53,
            "h": 54
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 565,
            "ay": 114,
            "w": 106,
            "h": 106
        }
    },
    "coffee": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 372,
            "ay": 126,
            "w": 60,
            "h": 59
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 434,
            "ay": 126,
            "w": 54,
            "h": 54
        },
        "mask2x": {
            "x": 157,
            "y": 123,
            "ax": 678,
            "ay": 114,
            "w": 106,
            "h": 106
        }
    },
    "dancer": {
        "vit": {
            "x": 85,
            "y": 59,
            "ax": 496,
            "ay": 126,
            "w": 45,
            "h": 61
        },
        "mask": {
            "x": 87,
            "y": 60,
            "ax": 558,
            "ay": 126,
            "w": 40,
            "h": 56
        },
        "mask2x": {
            "x": 175,
            "y": 121,
            "ax": 791,
            "ay": 114,
            "w": 78,
            "h": 111
        }
    },
    "dices": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 620,
            "ay": 126,
            "w": 61,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 682,
            "ay": 126,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 904,
            "ay": 114,
            "w": 111,
            "h": 111
        }
    },
    "disc": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 0,
            "ay": 189,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 62,
            "ay": 189,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 0,
            "ay": 228,
            "w": 111,
            "h": 111
        }
    },
    "disc-3": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 124,
            "ay": 189,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 186,
            "ay": 189,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 113,
            "ay": 228,
            "w": 111,
            "h": 111
        }
    },
    "drama": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 248,
            "ay": 189,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 310,
            "ay": 189,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 151,
            "y": 123,
            "ax": 226,
            "ay": 228,
            "w": 112,
            "h": 111
        }
    },
    "dumbbell": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 372,
            "ay": 189,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 75,
            "y": 61,
            "ax": 434,
            "ay": 189,
            "w": 57,
            "h": 57
        },
        "mask2x": {
            "x": 151,
            "y": 122,
            "ax": 339,
            "ay": 228,
            "w": 113,
            "h": 113
        }
    },
    "fish": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 496,
            "ay": 189,
            "w": 61,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 558,
            "ay": 189,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 452,
            "ay": 228,
            "w": 111,
            "h": 101
        }
    },
    "footprints": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 620,
            "ay": 189,
            "w": 57,
            "h": 62
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 682,
            "ay": 189,
            "w": 51,
            "h": 56
        },
        "mask2x": {
            "x": 157,
            "y": 123,
            "ax": 565,
            "ay": 228,
            "w": 101,
            "h": 111
        }
    },
    "gift": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 0,
            "ay": 252,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 62,
            "ay": 252,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 678,
            "ay": 228,
            "w": 101,
            "h": 101
        }
    },
    "goal": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 124,
            "ay": 252,
            "w": 57,
            "h": 62
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 186,
            "ay": 252,
            "w": 51,
            "h": 56
        },
        "mask2x": {
            "x": 156,
            "y": 123,
            "ax": 791,
            "ay": 228,
            "w": 102,
            "h": 112
        }
    },
    "graduation-cap": {
        "vit": {
            "x": 73,
            "y": 67,
            "ax": 248,
            "ay": 252,
            "w": 62,
            "h": 47
        },
        "mask": {
            "x": 76,
            "y": 69,
            "ax": 310,
            "ay": 252,
            "w": 56,
            "h": 41
        },
        "mask2x": {
            "x": 152,
            "y": 138,
            "ax": 904,
            "ay": 228,
            "w": 112,
            "h": 81
        }
    },
    "guitar": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 372,
            "ay": 252,
            "w": 61,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 434,
            "ay": 252,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 0,
            "ay": 342,
            "w": 111,
            "h": 111
        }
    },
    "handshake": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 496,
            "ay": 252,
            "w": 62,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 558,
            "ay": 252,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 113,
            "ay": 342,
            "w": 111,
            "h": 102
        }
    },
    "headphones": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 620,
            "ay": 252,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 682,
            "ay": 252,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 226,
            "ay": 342,
            "w": 101,
            "h": 101
        }
    },
    "hockey": {
        "vit": {
            "x": 78,
            "y": 63,
            "ax": 0,
            "ay": 315,
            "w": 51,
            "h": 55
        },
        "mask": {
            "x": 81,
            "y": 64,
            "ax": 62,
            "ay": 315,
            "w": 46,
            "h": 50
        },
        "mask2x": {
            "x": 162,
            "y": 128,
            "ax": 339,
            "ay": 342,
            "w": 91,
            "h": 99
        }
    },
    "landmark": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 124,
            "ay": 315,
            "w": 57,
            "h": 62
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 186,
            "ay": 315,
            "w": 52,
            "h": 56
        },
        "mask2x": {
            "x": 156,
            "y": 123,
            "ax": 452,
            "ay": 342,
            "w": 103,
            "h": 111
        }
    },
    "laptop": {
        "vit": {
            "x": 74,
            "y": 67,
            "ax": 248,
            "ay": 315,
            "w": 59,
            "h": 50
        },
        "mask": {
            "x": 77,
            "y": 69,
            "ax": 310,
            "ay": 315,
            "w": 53,
            "h": 43
        },
        "mask2x": {
            "x": 155,
            "y": 138,
            "ax": 565,
            "ay": 342,
            "w": 105,
            "h": 86
        }
    },
    "library": {
        "vit": {
            "x": 78,
            "y": 65,
            "ax": 372,
            "ay": 315,
            "w": 52,
            "h": 52
        },
        "mask": {
            "x": 81,
            "y": 66,
            "ax": 434,
            "ay": 315,
            "w": 46,
            "h": 46
        },
        "mask2x": {
            "x": 162,
            "y": 133,
            "ax": 678,
            "ay": 342,
            "w": 91,
            "h": 91
        }
    },
    "map": {
        "vit": {
            "x": 75,
            "y": 63,
            "ax": 496,
            "ay": 315,
            "w": 57,
            "h": 56
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 558,
            "ay": 315,
            "w": 51,
            "h": 50
        },
        "mask2x": {
            "x": 157,
            "y": 129,
            "ax": 791,
            "ay": 342,
            "w": 101,
            "h": 99
        }
    },
    "martini": {
        "vit": {
            "x": 80,
            "y": 62,
            "ax": 620,
            "ay": 315,
            "w": 47,
            "h": 60
        },
        "mask": {
            "x": 83,
            "y": 64,
            "ax": 682,
            "ay": 315,
            "w": 41,
            "h": 53
        },
        "mask2x": {
            "x": 167,
            "y": 128,
            "ax": 904,
            "ay": 342,
            "w": 81,
            "h": 106
        }
    },
    "mic-vocal": {
        "vit": {
            "x": 80,
            "y": 60,
            "ax": 0,
            "ay": 378,
            "w": 52,
            "h": 62
        },
        "mask": {
            "x": 82,
            "y": 61,
            "ax": 62,
            "ay": 378,
            "w": 47,
            "h": 56
        },
        "mask2x": {
            "x": 166,
            "y": 123,
            "ax": 0,
            "ay": 456,
            "w": 92,
            "h": 112
        }
    },
    "mountain": {
        "vit": {
            "x": 73,
            "y": 63,
            "ax": 124,
            "ay": 378,
            "w": 62,
            "h": 56
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 186,
            "ay": 378,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 113,
            "ay": 456,
            "w": 111,
            "h": 101
        }
    },
    "mountain-snow": {
        "vit": {
            "x": 73,
            "y": 63,
            "ax": 248,
            "ay": 378,
            "w": 62,
            "h": 56
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 310,
            "ay": 378,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 226,
            "ay": 456,
            "w": 111,
            "h": 101
        }
    },
    "music": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 372,
            "ay": 378,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 434,
            "ay": 378,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 339,
            "ay": 456,
            "w": 101,
            "h": 101
        }
    },
    "music-2": {
        "vit": {
            "x": 78,
            "y": 60,
            "ax": 496,
            "ay": 378,
            "w": 49,
            "h": 62
        },
        "mask": {
            "x": 81,
            "y": 61,
            "ax": 558,
            "ay": 378,
            "w": 44,
            "h": 56
        },
        "mask2x": {
            "x": 162,
            "y": 123,
            "ax": 452,
            "ay": 456,
            "w": 86,
            "h": 111
        }
    },
    "palette": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 620,
            "ay": 378,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 682,
            "ay": 378,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 565,
            "ay": 456,
            "w": 111,
            "h": 111
        }
    },
    "party-popper": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 0,
            "ay": 441,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 75,
            "y": 61,
            "ax": 62,
            "ay": 441,
            "w": 57,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 678,
            "ay": 456,
            "w": 112,
            "h": 111
        }
    },
    "piano": {
        "vit": {
            "x": 73,
            "y": 59,
            "ax": 124,
            "ay": 441,
            "w": 62,
            "h": 63
        },
        "mask": {
            "x": 76,
            "y": 60,
            "ax": 186,
            "ay": 441,
            "w": 56,
            "h": 57
        },
        "mask2x": {
            "x": 151,
            "y": 120,
            "ax": 791,
            "ay": 456,
            "w": 112,
            "h": 114
        }
    },
    "pingpong": {
        "vit": {
            "x": 78,
            "y": 60,
            "ax": 248,
            "ay": 441,
            "w": 54,
            "h": 59
        },
        "mask": {
            "x": 81,
            "y": 61,
            "ax": 310,
            "ay": 441,
            "w": 48,
            "h": 54
        },
        "mask2x": {
            "x": 162,
            "y": 123,
            "ax": 904,
            "ay": 456,
            "w": 95,
            "h": 106
        }
    },
    "presentation": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 372,
            "ay": 441,
            "w": 61,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 434,
            "ay": 441,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 0,
            "ay": 570,
            "w": 111,
            "h": 101
        }
    },
    "runner": {
        "vit": {
            "x": 82,
            "y": 62,
            "ax": 496,
            "ay": 441,
            "w": 45,
            "h": 56
        },
        "mask": {
            "x": 84,
            "y": 63,
            "ax": 558,
            "ay": 441,
            "w": 40,
            "h": 51
        },
        "mask2x": {
            "x": 169,
            "y": 126,
            "ax": 113,
            "ay": 570,
            "w": 79,
            "h": 101
        }
    },
    "scissors": {
        "vit": {
            "x": 75,
            "y": 63,
            "ax": 620,
            "ay": 441,
            "w": 55,
            "h": 56
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 682,
            "ay": 441,
            "w": 49,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 226,
            "ay": 570,
            "w": 96,
            "h": 101
        }
    },
    "search": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 0,
            "ay": 504,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 62,
            "ay": 504,
            "w": 52,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 339,
            "ay": 570,
            "w": 101,
            "h": 101
        }
    },
    "shopping-bag": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 124,
            "ay": 504,
            "w": 57,
            "h": 62
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 186,
            "ay": 504,
            "w": 51,
            "h": 56
        },
        "mask2x": {
            "x": 157,
            "y": 123,
            "ax": 452,
            "ay": 570,
            "w": 101,
            "h": 111
        }
    },
    "skate": {
        "vit": {
            "x": 81,
            "y": 65,
            "ax": 248,
            "ay": 504,
            "w": 49,
            "h": 49
        },
        "mask": {
            "x": 83,
            "y": 66,
            "ax": 310,
            "ay": 504,
            "w": 44,
            "h": 44
        },
        "mask2x": {
            "x": 167,
            "y": 133,
            "ax": 565,
            "ay": 570,
            "w": 86,
            "h": 86
        }
    },
    "snowflake": {
        "vit": {
            "x": 73,
            "y": 63,
            "ax": 372,
            "ay": 504,
            "w": 61,
            "h": 56
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 434,
            "ay": 504,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 678,
            "ay": 570,
            "w": 111,
            "h": 101
        }
    },
    "soccer": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 496,
            "ay": 504,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 558,
            "ay": 504,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 791,
            "ay": 570,
            "w": 101,
            "h": 101
        }
    },
    "soup": {
        "vit": {
            "x": 75,
            "y": 63,
            "ax": 620,
            "ay": 504,
            "w": 60,
            "h": 56
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 682,
            "ay": 504,
            "w": 54,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 904,
            "ay": 570,
            "w": 106,
            "h": 101
        }
    },
    "sparkles": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 0,
            "ay": 567,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 62,
            "ay": 567,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 0,
            "ay": 684,
            "w": 111,
            "h": 111
        }
    },
    "speech": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 124,
            "ay": 567,
            "w": 62,
            "h": 55
        },
        "mask": {
            "x": 76,
            "y": 63,
            "ax": 186,
            "ay": 567,
            "w": 56,
            "h": 49
        },
        "mask2x": {
            "x": 152,
            "y": 127,
            "ax": 113,
            "ay": 684,
            "w": 111,
            "h": 97
        }
    },
    "spool": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 248,
            "ay": 567,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 310,
            "ay": 567,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 226,
            "ay": 684,
            "w": 101,
            "h": 101
        }
    },
    "store": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 372,
            "ay": 567,
            "w": 62,
            "h": 59
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 434,
            "ay": 567,
            "w": 56,
            "h": 54
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 339,
            "ay": 684,
            "w": 111,
            "h": 106
        }
    },
    "tennis": {
        "vit": {
            "x": 75,
            "y": 62,
            "ax": 496,
            "ay": 567,
            "w": 57,
            "h": 57
        },
        "mask": {
            "x": 78,
            "y": 64,
            "ax": 558,
            "ay": 567,
            "w": 51,
            "h": 51
        },
        "mask2x": {
            "x": 157,
            "y": 128,
            "ax": 452,
            "ay": 684,
            "w": 101,
            "h": 101
        }
    },
    "ticket": {
        "vit": {
            "x": 73,
            "y": 67,
            "ax": 620,
            "ay": 567,
            "w": 62,
            "h": 47
        },
        "mask": {
            "x": 76,
            "y": 69,
            "ax": 682,
            "ay": 567,
            "w": 56,
            "h": 41
        },
        "mask2x": {
            "x": 152,
            "y": 138,
            "ax": 565,
            "ay": 684,
            "w": 111,
            "h": 81
        }
    },
    "tree-pine": {
        "vit": {
            "x": 77,
            "y": 62,
            "ax": 0,
            "ay": 630,
            "w": 53,
            "h": 59
        },
        "mask": {
            "x": 80,
            "y": 63,
            "ax": 62,
            "ay": 630,
            "w": 48,
            "h": 54
        },
        "mask2x": {
            "x": 160,
            "y": 128,
            "ax": 678,
            "ay": 684,
            "w": 95,
            "h": 106
        }
    },
    "trees": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 124,
            "ay": 630,
            "w": 60,
            "h": 59
        },
        "mask": {
            "x": 76,
            "y": 63,
            "ax": 186,
            "ay": 630,
            "w": 54,
            "h": 54
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 791,
            "ay": 684,
            "w": 108,
            "h": 106
        }
    },
    "trophy": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 248,
            "ay": 630,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 310,
            "ay": 630,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 904,
            "ay": 684,
            "w": 111,
            "h": 111
        }
    },
    "users": {
        "vit": {
            "x": 73,
            "y": 62,
            "ax": 372,
            "ay": 630,
            "w": 62,
            "h": 57
        },
        "mask": {
            "x": 76,
            "y": 64,
            "ax": 434,
            "ay": 630,
            "w": 56,
            "h": 51
        },
        "mask2x": {
            "x": 152,
            "y": 128,
            "ax": 0,
            "ay": 798,
            "w": 111,
            "h": 101
        }
    },
    "utensils": {
        "vit": {
            "x": 75,
            "y": 60,
            "ax": 496,
            "ay": 630,
            "w": 57,
            "h": 61
        },
        "mask": {
            "x": 78,
            "y": 61,
            "ax": 558,
            "ay": 630,
            "w": 51,
            "h": 56
        },
        "mask2x": {
            "x": 157,
            "y": 123,
            "ax": 113,
            "ay": 798,
            "w": 101,
            "h": 111
        }
    },
    "waves": {
        "vit": {
            "x": 73,
            "y": 67,
            "ax": 620,
            "ay": 630,
            "w": 62,
            "h": 47
        },
        "mask": {
            "x": 75,
            "y": 69,
            "ax": 682,
            "ay": 630,
            "w": 57,
            "h": 41
        },
        "mask2x": {
            "x": 152,
            "y": 138,
            "ax": 226,
            "ay": 798,
            "w": 111,
            "h": 81
        }
    },
    "wine": {
        "vit": {
            "x": 85,
            "y": 60,
            "ax": 0,
            "ay": 693,
            "w": 37,
            "h": 62
        },
        "mask": {
            "x": 88,
            "y": 61,
            "ax": 62,
            "ay": 693,
            "w": 31,
            "h": 56
        },
        "mask2x": {
            "x": 177,
            "y": 123,
            "ax": 339,
            "ay": 798,
            "w": 61,
            "h": 111
        }
    },
    "wrench": {
        "vit": {
            "x": 73,
            "y": 60,
            "ax": 124,
            "ay": 693,
            "w": 62,
            "h": 62
        },
        "mask": {
            "x": 76,
            "y": 61,
            "ax": 186,
            "ay": 693,
            "w": 56,
            "h": 56
        },
        "mask2x": {
            "x": 152,
            "y": 123,
            "ax": 452,
            "ay": 798,
            "w": 111,
            "h": 111
        }
    },
    "yoga": {
        "vit": {
            "x": 79,
            "y": 61,
            "ax": 248,
            "ay": 693,
            "w": 49,
            "h": 58
        },
        "mask": {
            "x": 82,
            "y": 62,
            "ax": 310,
            "ay": 693,
            "w": 44,
            "h": 52
        },
        "mask2x": {
            "x": 164,
            "y": 125,
            "ax": 565,
            "ay": 798,
            "w": 87,
            "h": 103
        }
    }
};
/** Ikonens 24 x 24-rutnät i brickans ruta (px vid DPR 2,5): hörnet och sidan -
 *  där en lös ikon (IKON_KÄLLOR) ska ligga ovanpå en kropp (stadsheron). */
export const IKON_RUTA = {"x":73.77,"y":58.77,"sida":60.46} as const;
/** Ikonens färg per kropp, så som webben ritar den: [r, g, b] för de ljusa
 *  kropparna (masken färgas), null = den vita ikonen med skugga. */
export const KROPP_BLÄCK: Record<string, readonly [number, number, number] | null> = {
    "kropp-music": null,
    "kropp-music-pop": null,
    "kropp-music-vald": [
        153,
        47,
        99
    ],
    "kropp-music-sparad": [
        236,
        72,
        153
    ],
    "kropp-music-sparad-vald": [
        153,
        47,
        99
    ],
    "kropp-music-guld": [
        91,
        58,
        6
    ],
    "kropp-music-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-music-stjarna": [
        91,
        58,
        6
    ],
    "kropp-music-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-music-gron": null,
    "kropp-music-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-stage": null,
    "kropp-stage-pop": null,
    "kropp-stage-vald": [
        96,
        33,
        152
    ],
    "kropp-stage-sparad": [
        147,
        51,
        234
    ],
    "kropp-stage-sparad-vald": [
        96,
        33,
        152
    ],
    "kropp-stage-guld": [
        91,
        58,
        6
    ],
    "kropp-stage-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-stage-stjarna": [
        91,
        58,
        6
    ],
    "kropp-stage-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-stage-gron": null,
    "kropp-stage-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-art": null,
    "kropp-art-pop": null,
    "kropp-art-vald": [
        162,
        75,
        14
    ],
    "kropp-art-sparad": [
        249,
        115,
        22
    ],
    "kropp-art-sparad-vald": [
        162,
        75,
        14
    ],
    "kropp-art-guld": [
        91,
        58,
        6
    ],
    "kropp-art-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-art-stjarna": [
        91,
        58,
        6
    ],
    "kropp-art-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-art-gron": null,
    "kropp-art-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-sport": null,
    "kropp-sport-pop": null,
    "kropp-sport-vald": [
        155,
        44,
        44
    ],
    "kropp-sport-sparad": [
        239,
        68,
        68
    ],
    "kropp-sport-sparad-vald": [
        155,
        44,
        44
    ],
    "kropp-sport-guld": [
        91,
        58,
        6
    ],
    "kropp-sport-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-sport-stjarna": [
        91,
        58,
        6
    ],
    "kropp-sport-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-sport-gron": null,
    "kropp-sport-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-food": null,
    "kropp-food-pop": null,
    "kropp-food-vald": [
        141,
        77,
        4
    ],
    "kropp-food-sparad": [
        217,
        119,
        6
    ],
    "kropp-food-sparad-vald": [
        141,
        77,
        4
    ],
    "kropp-food-guld": [
        91,
        58,
        6
    ],
    "kropp-food-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-food-stjarna": [
        91,
        58,
        6
    ],
    "kropp-food-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-food-gron": null,
    "kropp-food-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-market": null,
    "kropp-market-pop": null,
    "kropp-market-vald": [
        3,
        98,
        68
    ],
    "kropp-market-sparad": [
        5,
        150,
        105
    ],
    "kropp-market-sparad-vald": [
        3,
        98,
        68
    ],
    "kropp-market-guld": [
        91,
        58,
        6
    ],
    "kropp-market-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-market-stjarna": [
        91,
        58,
        6
    ],
    "kropp-market-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-market-gron": null,
    "kropp-market-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-party": null,
    "kropp-party-pop": null,
    "kropp-party-vald": [
        125,
        25,
        137
    ],
    "kropp-party-sparad": [
        192,
        38,
        211
    ],
    "kropp-party-sparad-vald": [
        125,
        25,
        137
    ],
    "kropp-party-guld": [
        91,
        58,
        6
    ],
    "kropp-party-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-party-stjarna": [
        91,
        58,
        6
    ],
    "kropp-party-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-party-gron": null,
    "kropp-party-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-social": null,
    "kropp-social-pop": null,
    "kropp-social-vald": [
        13,
        120,
        108
    ],
    "kropp-social-sparad": [
        20,
        184,
        166
    ],
    "kropp-social-sparad-vald": [
        13,
        120,
        108
    ],
    "kropp-social-guld": [
        91,
        58,
        6
    ],
    "kropp-social-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-social-stjarna": [
        91,
        58,
        6
    ],
    "kropp-social-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-social-gron": null,
    "kropp-social-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-course": null,
    "kropp-course-pop": null,
    "kropp-course-vald": [
        38,
        85,
        160
    ],
    "kropp-course-sparad": [
        59,
        130,
        246
    ],
    "kropp-course-sparad-vald": [
        38,
        85,
        160
    ],
    "kropp-course-guld": [
        91,
        58,
        6
    ],
    "kropp-course-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-course-stjarna": [
        91,
        58,
        6
    ],
    "kropp-course-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-course-gron": null,
    "kropp-course-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-family": null,
    "kropp-family-pop": null,
    "kropp-family-vald": [
        4,
        118,
        138
    ],
    "kropp-family-sparad": [
        6,
        182,
        212
    ],
    "kropp-family-sparad-vald": [
        4,
        118,
        138
    ],
    "kropp-family-guld": [
        91,
        58,
        6
    ],
    "kropp-family-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-family-stjarna": [
        91,
        58,
        6
    ],
    "kropp-family-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-family-gron": null,
    "kropp-family-gron-vald": [
        3,
        98,
        68
    ],
    "kropp-other": null,
    "kropp-other-pop": null,
    "kropp-other-vald": [
        96,
        106,
        120
    ],
    "kropp-other-sparad": [
        148,
        163,
        184
    ],
    "kropp-other-sparad-vald": [
        96,
        106,
        120
    ],
    "kropp-other-guld": [
        91,
        58,
        6
    ],
    "kropp-other-guld-vald": [
        159,
        103,
        7
    ],
    "kropp-other-stjarna": [
        91,
        58,
        6
    ],
    "kropp-other-stjarna-vald": [
        159,
        103,
        7
    ],
    "kropp-other-gron": null,
    "kropp-other-gron-vald": [
        3,
        98,
        68
    ]
};
