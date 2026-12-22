// Well-known sites, so that a name is enough even on the first day, when the history is empty.
window.VelmSites = [
  ['youtube.com', 'YouTube', 'ютуб', 'ютюб'], ['google.com', 'Google', 'гугл'], ['mail.google.com', 'Gmail', 'гмейл', 'джимейл'],
  ['maps.google.com', 'Google Maps', 'гугл карты'], ['translate.google.com', 'Google Переводчик', 'google translate', 'гугл переводчик', 'переводчик'], ['drive.google.com', 'Google Диск', 'google drive', 'гугл диск'],
  ['wikipedia.org', 'Wikipedia', 'википедия'], ['github.com', 'GitHub', 'гитхаб'], ['stackoverflow.com', 'Stack Overflow'], ['habr.com', 'Хабр', 'habr'],
  ['telegram.org', 'Telegram', 'телеграм'], ['web.telegram.org', 'Telegram Web', 'телеграм веб'], ['web.whatsapp.com', 'WhatsApp Web', 'ватсап', 'вотсап'], ['discord.com', 'Discord', 'дискорд'],
  ['instagram.com', 'Instagram', 'инстаграм'], ['facebook.com', 'Facebook', 'фейсбук'], ['x.com', 'X', 'twitter', 'твиттер'], ['tiktok.com', 'TikTok', 'тикток'], ['reddit.com', 'Reddit', 'реддит'],
  ['pinterest.com', 'Pinterest', 'пинтерест'], ['linkedin.com', 'LinkedIn', 'линкедин'], ['twitch.tv', 'Twitch', 'твич'], ['netflix.com', 'Netflix', 'нетфликс'], ['spotify.com', 'Spotify', 'спотифай'],
  ['soundcloud.com', 'SoundCloud', 'саундклауд'], ['store.steampowered.com', 'Steam', 'стим'], ['epicgames.com', 'Epic Games', 'эпик геймс'], ['roblox.com', 'Roblox', 'роблокс'],
  ['claude.ai', 'Claude', 'клод'], ['chatgpt.com', 'ChatGPT', 'чат гпт', 'чатгпт'], ['figma.com', 'Figma', 'фигма'], ['notion.so', 'Notion', 'ноушен'], ['canva.com', 'Canva', 'канва'],
  ['amazon.com', 'Amazon', 'амазон'], ['aliexpress.com', 'AliExpress', 'алиэкспресс'], ['ebay.com', 'eBay', 'ебей'], ['rozetka.com.ua', 'Rozetka', 'розетка'], ['olx.ua', 'OLX', 'олх'], ['prom.ua', 'Prom', 'пром'],
  ['novaposhta.ua', 'Нова пошта', 'новая почта'], ['booking.com', 'Booking', 'букинг'], ['imdb.com', 'IMDb'], ['microsoft.com', 'Microsoft', 'майкрософт'], ['apple.com', 'Apple', 'эпл'], ['duckduckgo.com', 'DuckDuckGo'],
  ['docs.google.com', 'Google Документы', 'google docs', 'гугл документы', 'гугл докс'], ['calendar.google.com', 'Google Календарь', 'google calendar', 'гугл календарь'], ['meet.google.com', 'Google Meet', 'гугл мит'], ['photos.google.com', 'Google Фото', 'google photos', 'гугл фото'], ['keep.google.com', 'Google Keep', 'гугл заметки'],
  ['gemini.google.com', 'Gemini', 'джемини', 'гемини'], ['copilot.microsoft.com', 'Copilot', 'копайлот'], ['perplexity.ai', 'Perplexity', 'перплексити'], ['chat.deepseek.com', 'DeepSeek', 'дипсик'], ['grok.com', 'Grok', 'грок'], ['chat.mistral.ai', 'Mistral', 'мистраль']
].map(([host, name, ...also]) => ({ host, name, words: [host, name, ...also].map((w) => w.toLowerCase()) }));
