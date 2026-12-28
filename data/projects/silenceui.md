## Quick start

```lua
local Library = loadstring(game:HttpGet("https://raw.githubusercontent.com/silencedevs/SilenceScripts/refs/heads/main/libraries/silenceui/loader.luau"))()

local window = Library:CreateWindow({
    Title = "My script",
    Folder = "MyScript",
    ToggleKey = Enum.KeyCode.RightShift,
})

local farming = window:Tab({
    Title = "Farming",
    Icon = "dumbbell",
    Color = Color3.fromHex("FF8D28"),
})

local section = farming:Section({
    Title = "Automation",
})
```

Icons are <a href="https://lucide.dev" target="_blank" rel="noopener noreferrer">Lucide</a> names

## Controls

```lua
local autoFarm = section:Switch({
    Title = "Auto Farm",
    Icon = "zap",
    Callback = function(enabled)
        print("Auto Farm:", enabled)
    end,
})

section:Slider({
    Title = "Speed",
    Min = 16,
    Max = 200,
    Default = 80,
    Callback = function(speed)
        print("Speed:", speed)
    end,
})

section:Dropdown({
    Title = "Rock",
    Values = {"Tiny Rock", "Large Rock"},
    Default = "Tiny Rock",
    Callback = function(rock)
        print("Rock:", rock)
    end,
})

section:Textbox({
    Title = "Player",
    Placeholder = "Username",
    Callback = function(name)
        print("Player:", name)
    end,
})

section:Button({
    Title = "Collect Chests",
    Callback = function()
        window:Notify({
            Title = "Done",
            Text = "All chests collected",
            Icon = "gift",
        })
    end,
})

local status = section:Label({
    Title = "Status",
    Value = "Waiting",
})

status:SetValue("Running")
autoFarm:Set(true)
```

## Settings and configs

Two ready-made tabs for the look, the language and saved settings

```lua
window:AddConfigTab()
window:AddAppearanceTab()
```

## Translations

Your English text is the key. Texts without a translation stay English

```lua
Library:AddTranslations({
    de = {
        ["Speed"] = "Tempo",
        ["Collect Chests"] = "Truhen einsammeln",
    },
})
```

The <a href="https://github.com/silencedevs/SilenceScripts/blob/main/libraries/silenceui/example.luau" target="_blank" rel="noopener noreferrer">full example</a> also shows your own themes, greetings and header buttons
