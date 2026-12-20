export function metadata(url, score) {
  const origin = url ? new URL(url).origin : "";
  const page = origin + (score ? "/challenge/" + score.id : "/");
  const img = score ? page + ".png" : origin + "/assets/share.jpg";
  const title = score
    ? `${score.nickname} scored ${score.points} points · Beat me at Grocery Runner`
    : "Grocery Runner · Race the clock at Holy Foods";
  const caption = score
    ? `Can you beat ${score.nickname} with ${score.size} items on the list? Play free on desktop.`
    : "Your wife sent the list. Sprint the aisles, pick the right groceries and beat the clock. Play free on desktop.";
  const alt = score
    ? `${score.nickname} · ${score.points} points · ${score.size} items. Beat me at Grocery Runner!`
    : "Grocery Runner. A shopper races through the store with a basket of apples and bread.";
  return `<meta name="description" content="${caption}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Grocery Runner">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${caption}">
${origin ? '<meta property="og:url" content="' + page + '">' : ""}
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="${score ? "image/png" : "image/jpeg"}">
<meta property="og:image:width" content="${score ? 1200 : 1734}">
<meta property="og:image:height" content="${score ? 630 : 907}">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${caption}">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${alt}">`;
}
