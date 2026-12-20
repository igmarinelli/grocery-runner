// Runs before the 3D bundle, including on devices that will never fetch it.
const phone =
  navigator.userAgentData?.mobile ||
  /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Mobile/i.test(
    navigator.userAgent,
  ) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
  (matchMedia("(pointer: coarse) and (hover: none)").matches &&
    !matchMedia("(any-pointer: fine)").matches);
const get = (id) => document.getElementById(id);
document.body.classList.add("market");
if (phone) {
  get("lobby").hidden = true;
  get("desktopOnly").hidden = false;
  get("desktopOnly").prepend(get("title").querySelector("h1"));
  get("desktopOnly").querySelector("h2").before(get("challenge"));
  get("desktopOnly").append(get("creator"));
  get("copyLink").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      get("copyLink").textContent = "Link copied";
    } catch {
      get("copyLink").textContent = "Copy the address above";
    }
  };
  get("shop").hidden = get("backdrop").hidden = true;
} else {
  const meter = get("loadProgress");
  window.loadShop = (value, label) => {
    meter.value = Math.max(meter.value, value);
    get("loadStep").textContent = label;
    get("loadValue").textContent = Math.floor(meter.value) + "%";
  };
  window.loadFailure = () => {
    get("loading").hidden = true;
    get("failed").hidden = false;
    get("failed").textContent =
      "The market couldn’t load. Check your connection and reload the page.";
  };
  window.loadShop(5, "Opening the store");
  if (get("art").dataset.src) get("art").src = get("art").dataset.src;
  const file = get("loading").dataset.bundle;
  if (file) {
    const tag = document.createElement("script");
    tag.src = file;
    tag.onerror = window.loadFailure;
    document.head.append(tag);
    // Start the full-resolution texture requests alongside the script. Match
    // the anonymous CORS mode of Three's ImageLoader to reuse each response.
    const images = get("loading").dataset.images.split(" ").filter(Boolean);
    let received = 0;
    for (const src of images) {
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "image";
      link.crossOrigin = "anonymous";
      link.href = src;
      link.onload = () => {
        received++;
        if (meter.value < 22)
          window.loadShop(
            5 + Math.floor((16 * received) / images.length),
            "Loading textures",
          );
      };
      document.head.append(link);
    }
  }
}
