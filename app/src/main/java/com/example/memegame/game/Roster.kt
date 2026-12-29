package com.example.memegame.game

/** A playable meme. The art for each [id] lives in ui/CharacterArt.kt. */
data class Meme(
    val id: String,
    val name: String,
    val title: String,
    val catchphrase: String,
    val lines: List<String>,
)

object Roster {
    val all = listOf(
        Meme(
            "tung", "Tung Tung Sahur", "The 3 AM alarm", "Tung tung tung!",
            listOf("TUNG. TUNG. TUNG. That was your skull.", "I knock three times. You fall once.", "Snooze button? I ate it."),
        ),
        Meme(
            "sheru", "Sheru Bhai", "King of the mohalla", "Bhai aa gaya!",
            listOf("Side ho ja, bhai ka suit naya hai.", "Sher akela aata hai. Uber se.", "Beta, jungle mera, WiFi bhi mera."),
        ),
        Meme(
            "tralalero", "Tralalero Tralala", "Three shoes, zero brakes", "Tralalero!",
            listOf("I have three sneakers and you still can't catch me.", "Shark on land. Your problem now.", "These kicks cost more than your phone."),
        ),
        Meme(
            "ballerina", "Ballerina Cappuccina", "Extra shot, extra spin", "Mi mi mi mi!",
            listOf("One pirouette and you're decaf.", "I spin. You spill.", "Served hot. You, served cold."),
        ),
        Meme(
            "patapim", "Brr Brr Patapim", "Big feet energy", "Brr brr patapim!",
            listOf("My foot is bigger than your future.", "Brr brr. That's the sound of you losing.", "I grew this nose just to look down on you."),
        ),
        Meme(
            "banana", "Chimpanzini Bananini", "Unpeelable", "Bananini!",
            listOf("You can't peel this.", "You slipped before I even moved.", "Potassium levels: illegal."),
        ),
        Meme(
            "lirili", "Lirili Larila", "Cactus with a trunk", "Lirili larila!",
            listOf("Hug me. I dare you.", "I stopped time to watch you lose twice.", "Sandals on. Mercy off."),
        ),
        Meme(
            "chai", "Chai Don", "Boss of the tapri", "Ek cutting, do thappad!",
            listOf("Tu biscuit hai. Main chai. Doob ja.", "Adrak wali beating, extra strong.", "Bill tera, izzat meri."),
        ),
    )

    fun byId(id: String): Meme = all.firstOrNull { it.id == id } ?: all.first()

    val prompts = listOf(
        "Who steals the last samosa?",
        "Who survives a joint family wedding?",
        "Who wins the fight for the window seat?",
        "Who makes the teacher cry first?",
        "Who gets the WiFi password from the neighbour?",
        "Who would be the worst roommate?",
        "Who bargains the shopkeeper down to zero?",
        "Who runs faster when mom picks up the chappal?",
        "Who ruins the group photo?",
        "Who becomes Prime Minister by accident?",
        "Who wins gully cricket by cheating?",
        "Who sends the 6 AM good morning message?",
        "Who eats the most momos?",
        "Who gets kicked out of the gym?",
        "Who talks through the entire movie?",
        "Who goes viral for the wrong reason?",
    )

    val genericLines = listOf(
        "Your WiFi has one bar and so does your brain.",
        "I've seen loading screens with more personality.",
        "Even your alarm gave up on you.",
        "You're the 'terms and conditions' of people.",
        "Log kya kahenge? They'll say I won.",
        "You peaked in the tutorial.",
        "My nani hits harder. With one slipper.",
        "Emotional damage. Physical damage. Data damage.",
        "You bring a meme, I bring the comment section.",
        "Delete your account. I'll wait.",
        "You're a repost of a repost.",
        "Beta, tumse na ho payega.",
        "I don't need WiFi to disconnect you.",
        "Your best move is Alt+F4.",
        "You got ratioed by a potato.",
        "Skill issue. Lifelong.",
    )

    val botNames = listOf("Pappu", "Chintu", "Golu", "Bunty", "Pinky", "Tinku", "Babloo", "Sweety")
    val reactions = listOf("😂", "🔥", "💀", "👏", "🤡", "🍅")
}
