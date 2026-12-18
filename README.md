# Toucan sky

A pixel-art panel for Claude Code that fills with toucans as you use your weekly limit.

![Fourteen toucans busy in two trees under a rainbow](assets/day.png)

- **One toucan for every 4%** of your weekly limit, up to 24. All your sessions on a computer show the same flock.
- **They keep busy.** They juggle, read, nap, play the ukulele, do backflips, and every so often fly off to another spot.
- **The sky follows your clock**, with the sun by day and the moon by night.
- **The sign in the middle** shows how much of the week you have used, and counts down to the reset.
- **At 100% there is a party.** You can't miss it.

![The party at 100%, with a giant toucan](assets/party.png)

## Install

At the prompt of Claude Code in a terminal:

```
/plugin install toucan-sky --marketplace or-menachem/toucan-sky
```

From a shell:

```
claude plugin install toucan-sky --marketplace or-menachem/toucan-sky
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `or-menachem/toucan-sky`, then **Add plugin**.

## Use

The panel opens with each session. `/toucans` opens it again if you closed it.

The picture needs the Claude desktop app's Code tab. In a terminal the panel shows the same figures as text. Claude reports the weekly limit with a reply, so the sky may be empty until the first one, and it stays empty on an account with no weekly limit.

**Debug** under the picture opens two sliders above the prompt, for the time of day and the usage, to see any sky you like. They change nothing but what you see.

## Good to know

- It sends nothing anywhere. It keeps your last weekly percentage, the reset time and when it was read in Claude Code's own plugin storage on your computer.
- The party is bright and full of movement. Its big color changes are slow, with no strobing.

## Change it

The art is drawn by code. Edit `art/bake.mjs`, then:

```
node art/bake.mjs
claude plugin validate .
claude plugin test .
```

## License

[MIT](LICENSE)
