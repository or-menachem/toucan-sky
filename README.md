# Toucan sky

A pixel-art panel for Claude Code that fills with toucans as you use your weekly limit.

![Fourteen toucans busy in two trees under a rainbow](assets/day.png)

- **One toucan for every 4%** of your weekly limit, up to 24. All your sessions on a computer show the same flock.
- **100 different toucans to collect**, from common to legendary. The book in the corner of the picture is the album: it keeps everyone who ever came, and the same one can come again.
- **Click a toucan** and it squawks and does a trick. **Sound on** under the picture turns the squawks off.
- **They keep busy.** They juggle, read, nap, play the ukulele, do backflips, and every so often fly off to another spot. They type along while Claude works, cheer when it is done, and take fright when something fails.
- **A little tree shows the 5-hour limit.** It grows from a sprout, bears fruit that the toucans come to eat, and glows a little when the limit is used up. At the reset the toucans pull it up and carry it away, and a new sprout comes up.
- **The sky follows your clock**, with the sun by day and the moon by night.
- **The sign in the middle** shows how much of the week you have used, and counts down to the reset.
- **The forecast** below says where the week ends at this pace, or when you run out.
- **Last call**: on the last day of the week the sky turns to sunset, and a toucan pulls a banner with what is left to use.
- **At 100% there is a party.** You can't miss it.

![The party at 100%, with a disco ball and a cake](assets/party.png)

## It uses none of your limit

Nothing in it ever calls Claude or adds to what Claude reads. It only watches. `node tests/no-usage.mjs` fails if a change breaks that.

## The toucans

![All hundred toucans](assets/album.png)

Each place in the flock rolls for a toucan: about half are common, and one in seventy is legendary. They stay in the album when a new week empties the sky.

## Holidays

![Hanukkah, last call, Halloween and Christmas](assets/holidays.png)

The place and the toucans dress up for Rosh Hashanah, Hanukkah, Purim, Passover, Yom HaAtzmaut, Lag BaOmer, Shavuot, Christmas, Halloween, Thanksgiving, St. Patrick's Day and the 4th of July. Each has a toucan of its own that comes far more often on its days. The dates are worked out on your computer, and a Jewish holiday begins the evening before.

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

The picture needs the Claude desktop app's Code tab, and so do the album and the clicks. In a terminal the panel shows the same figures as text. Claude reports the weekly limit with a reply, so the sky may be empty until the first one, and it stays empty on an account with no weekly limit. The little tree needs a 5-hour limit in the same way.

**Debug** under the picture opens three sliders above the prompt, for the time of day, the usage and the little tree, and a button for each holiday, for last call and for the reset of the tree, to see any sky you like. They change nothing but what you see, and add nothing to the album.

## Good to know

- It sends nothing anywhere. In Claude Code's own plugin storage on your computer it keeps your last weekly and 5-hour percentages, their reset times and when they were read, which toucans came in which week, whether the sound is off, and the last week it called last call.
- The party is bright and full of movement. Its big color changes are slow, with no strobing.

## Change it

The art is drawn by code. Edit `art/bake.mjs` for the scene, `art/species.mjs` for the toucans, `art/holidays.mjs` for the holidays or `art/squawk.mjs` for the squawks, then:

```
node art/bake.mjs
node art/squawk.mjs
claude plugin validate .
claude plugin test .
node tests/no-usage.mjs
```

Add new toucans at the end of the list only: albums remember them by their place in it.

## License

[MIT](LICENSE)
