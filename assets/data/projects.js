(function () {
  window.TAHOOR_DATA = window.TAHOOR_DATA || {};
  // metrics, live, video and note are optional. live and video become extra links.
  window.TAHOOR_DATA.projects = [
    {
      name: "YEET",
      note: "currently working on",
      description: "autonomous gameplay intelligence engine combining computer vision, projectile physics, contextual memory and shot planning",
      metrics: "0.92 detection F1 @ IoU 0.50 (6-scene dev set)",
      tech: ["Python", "PyTorch", "OpenCV", "CUDA"],
      url: "https://github.com/TaH00R/YEET",
    },
    {
      name: "SearchGO",
      description: "search engine built from scratch with inverted indexing, BM25 ranking, compressed indexes and concurrent HTTP serving",
      metrics: "3.3 ms median search over 60k docs · 72k req/s sustained",
      tech: ["Go", "Information Retrieval"],
      url: "https://github.com/TaH00R/searchGO",
    },
    {
      name: "Chromatic",
      description: "language-inspired VS Code themes powered by an OKLCH color engine",
      metrics: "126 themes · 42 palette families",
      tech: ["TypeScript", "VS Code", "OKLCH"],
      url: "https://github.com/TaH00R/chromatic",
      live: { label: "marketplace", url: "https://marketplace.visualstudio.com/items?itemName=tah00r.chromatic-studio" },
    },
    {
      name: "PLEASE CLOSE THIS TAB",
      description: "experimental psychological horror game exploring digital addiction through an interactive browser experience",
      tech: ["TypeScript"],
      url: "https://github.com/TaH00R/please-close-this-tab",
      live: { label: "live demo", url: "https://itadaptsand.itremembers.live/" },
      video: { label: "youtube", url: "https://youtu.be/bXYghW_hMoU" },
    },
    {
      name: "PacketLens",
      description: "network observability and performance monitoring tool",
      tech: ["Go", "Networking"],
      url: "https://github.com/TaH00R/packetlens",
    },
    {
      name: "BreakNet",
      description: "lightweight network fault-injection proxy with programmable chaos scenarios and real-time traffic visualization",
      metrics: "21.7k req/s · 0.78 ms added median latency",
      tech: ["Java", "Networking"],
      url: "https://github.com/TaH00R/breaknet",
    },
    {
      name: "ThreadStorm",
      description: "custom concurrent task execution engine built entirely using core Java",
      metrics: "2.7× sequential throughput (2,000-task benchmark)",
      tech: ["Java", "Concurrency"],
      url: "https://github.com/TaH00R/threadstorm",
    },
    {
      name: "HTTP Servers Bench",
      description: "HTTP servers built from scratch and benchmarked against each other",
      metrics: "6 languages · up to 1,000 concurrent connections",
      tech: ["Networking", "Benchmarking"],
      url: "https://github.com/TaH00R/http-servers-bench",
    },
    {
      name: "Dev Setup",
      note: "in development",
      description: "automated development environment setup tool for Windows and Linux",
      tech: ["Python", "Shell"],
      url: "https://github.com/TaH00R/dev_setup",
    },
    {
      name: "Mathematical Laboratory",
      description: "collection of 50 interactive mathematical visualizations",
      tech: ["JavaScript", "Mathematics"],
      url: "https://github.com/TaH00R/mathematical-laboratory",
      live: { label: "live demo", url: "https://experiments.tahoor.dev/" },
    },
  ];
})();
