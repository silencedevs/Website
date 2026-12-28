## Quick start

```lua
local base = "https://raw.githubusercontent.com/silencedevs/SilenceScripts/d0f2d9fb2d3486594145ae00cb69b6508a7e8f9d/libraries/eleriumv2/"
local library = loadstring(game:HttpGet(base .. "eleriumv2.luau"))()

local window = library:AddWindow("My script", {
    main_color = Color3.fromRGB(138, 0, 0),
    min_size = Vector2.new(500, 560),
    can_resize = true,
})

local main = window:AddTab("Main")
main:Show()
```

## Controls

```lua
main:AddHeading("Farming")

local status = main:AddLabel("Waiting")
status.Text = "Running"

main:AddButton("Collect Chests", function()
    print("Collected")
end)

main:AddSwitch("Auto Farm", function(enabled)
    print("Auto Farm:", enabled)
end)

main:AddSlider("Speed", function(speed)
    print("Speed:", speed)
end, {min = 16, max = 200})

main:AddTextBox("Username", function(name)
    print("Player:", name)
end)

local rocks = main:AddDropdown("Rock", function(rock)
    print("Rock:", rock)
end)
rocks:Add("Tiny Rock")
rocks:Add("Large Rock")

main:AddKeybind("Hotkey", function()
    print("Pressed")
end, {standard = Enum.KeyCode.F})

main:AddColorPicker(function(color)
    print("Color:", color)
end)
```

## Settings and configs

Load both add-ons before you create the window

```lua
library:Use(loadstring(game:HttpGet(base .. "modules/Customize.luau"))())
library:Use(loadstring(game:HttpGet(base .. "modules/ConfigManager.luau"))())
```

Add their tabs after all your controls

```lua
window:AddCustomizeTab()

local _, configs = window:AddConfigTab({
    Folder = "Silence/Configs/MyScript",
})
configs:LoadStartup()
```

## Window

```lua
window:SetTitle("New title")
window:SetTheme({MainColor = Color3.fromRGB(0, 120, 255)})
window:Minimize(true)
window:Destroy()
```
