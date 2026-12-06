const Discord = require("discord.js")
const fs = require('fs')
const env='production'; //set to either production or debug
const config=require('./config.json');
//const bearer="Bearer " + config[env].twitterBearer;
const webhookid=config[env].id
const webhooktoken=config[env].token

let watching = JSON.parse(fs.readFileSync('./watching.json'))

let since = fs.readFileSync('./last.txt')

const webhookClient = new Discord.WebhookClient({id:webhookid, token:webhooktoken});

const t = require('rettiwt-api')
const twitter = new t.Rettiwt({apiKey: config[env].twitterBearer})

const twitters = [
    twitter
]
let twitterIndex = 0

var twitterUsing = twitters[0]

async function search() {
    try {
        let search = await twitterUsing.tweet.search({
            fromUsers: watching,
            sinceId: since.toString()
        })

        search.list.sort((a, b) => a.id - b.id)
        console.log('got tweets, length:', search.list.length, JSON.stringify(watching))

        let sinceChanged = false;

        for (let tweet of search.list) {
            if (tweet.id > since) {
                since = tweet.id
                sinceChanged = true;
            }
            let attachments = []
            if (tweet.media) {
                for (let media of tweet.media) {
                    console.log(media)
                    const response = await fetch(media.url);
                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    let url = new URL(media.url)
                
                    let att = new Discord.AttachmentBuilder()
                        .setFile(buffer)
                        .setName(url.pathname.replaceAll("/","_"))
                    attachments.push(att)
                }
            }

            webhookClient.send({
                content: `<@&1346993378558218381> [Tweet from ${tweet.tweetBy.userName} ${tweet.replyTo ? "(replying to someone)" : ""}](<https://twitter.com/i/status/${tweet.id}>)
${tweet.fullText}`,
                allowedMentions: {parse: [], roles: ['1346993378558218381']},
                files: attachments
            })
        }

        if (sinceChanged) {
            fs.writeFileSync('./last.txt', since)
        }
    } catch (err) {
        console.warn(err)
    }
    twitterIndex += 1
    twitterIndex %= twitters.length
    console.log('rotating twitter index to', twitterIndex)
    twitterUsing = twitters[twitterIndex]
}

setInterval(search, 60000)
setImmediate(search)

setInterval(async() => {
    watching = JSON.parse(fs.readFileSync('./watching.json'))
}, 5000)
console.log('ready')