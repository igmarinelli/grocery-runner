export function metadata(url){
  const origin=url?new URL(url).origin:"";
  const img=origin+"/assets/share.jpg";
  const title="Grocery Runner · Race the clock at Holy Foods";
  const caption="Your wife sent the list. Sprint the aisles, pick the right groceries and beat the clock. Play free on desktop.";
  const alt="Grocery Runner. A shopper races through the store with a basket of apples and bread.";
  return `<meta name="description" content="${caption}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Grocery Runner">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${caption}">
${origin?'<meta property="og:url" content="'+origin+'/">':''}
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1734">
<meta property="og:image:height" content="907">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${caption}">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${alt}">`;
}
