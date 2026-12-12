/**
 * SEO-CORE.js — Ozylix dynamic structured data
 * ─────────────────────────────────────────────────
 * Extracted from the inline <script type="application/ld+json"> block
 * (19 Aug 2026, Manus SEO pass). The 16-product static catalogue —
 * every entry hardcoded "OutOfStock" regardless of real stock — has
 * been replaced by emitProductGraph(), which reads the live
 * PRODUCTS array (store-core.js) and emits correct
 * Product + Offer markup with InStock/OutOfStock availability.
 */
(function () {
  var STATIC_GRAPH = [{"@type": ["Organization", "OnlineStore"], "@id": "https://www.ozylix.com/#organization", "name": "Ozylix", "alternateName": ["Ozylix", "Ozylix India", "Ozylix Effervescent", "ozylix.com"], "url": "https://www.ozylix.com/", "logo": {"@type": "ImageObject", "@id": "https://www.ozylix.com/#logo", "url": "assets/ozylix-icon-512.png", "caption": "Ozylix Logo — Empower Your Health", "width": 346, "height": 166}, "image": {"@type": "ImageObject", "url": "https://static.wixstatic.com/media/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg/v1/fill/w_1200,h_630,al_c,q_85,enc_avif,quality_auto/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg", "caption": "Ozylix — Premium Effervescent Vitamin Supplements, Anand Gujarat India"}, "description": "Ozylix is the Indian direct-to-consumer supplement brand. It sells effervescent vitamin tablets online across India — L-Glutathione for skin, Vitamin C with Amla, Apple Cider Vinegar, Ashwagandha, rehydration, bone health, men's and women's multivitamins, and the Multidiata 19-nutrient multivitamin. Products are made in Ozylix's FSSAI approved facility in Anand, Gujarat, and shipped direct from the maker with no reseller markup.", "slogan": "Empower Your Health", "foundingDate": "2022", "foundingLocation": {"@type": "Place", "name": "Anand, Gujarat, India"}, "founder": {"@id": "https://www.ozylix.com/#founder"}, "address": {"@type": "PostalAddress", "streetAddress": "R.S.Cinema, 5, Rajeshree Society Rd, behind R & S Cinemas, Vivekanand Wadi", "addressLocality": "Anand", "addressRegion": "Gujarat", "postalCode": "388001", "addressCountry": "IN"}, "geo": {"@type": "GeoCoordinates", "latitude": 22.5645, "longitude": 72.9289}, "telephone": "+91-98985-82650", "email": "hi@ozylix.com", "contactPoint": [{"@type": "ContactPoint", "telephone": "+91-98985-82650", "contactType": "customer service", "areaServed": "IN", "availableLanguage": ["English", "Hindi", "Gujarati"]}, {"@type": "ContactPoint", "telephone": "+91-98985-82650", "contactType": "sales", "areaServed": "IN", "availableLanguage": ["English", "Hindi", "Gujarati"]}], "sameAs": ["https://www.ozylix.com", "https://www.instagram.com/ozylix_care", "https://www.linkedin.com/company/ozylix-healthcare", "https://www.facebook.com/Ozylix", "https://www.indiamart.com/ozylix-healthcare", "https://www.1mg.com/otc/Ozylix-multidiata-tablet", "https://www.ozylix.com"], "hasCredential": [{"@type": "EducationalOccupationalCredential", "credentialCategory": "FSSAI Licensed", "recognizedBy": {"@type": "GovernmentOrganization", "name": "Food Safety and Standards Authority of India"}}, {"@type": "EducationalOccupationalCredential", "credentialCategory": "FSSAI Licensed", "recognizedBy": {"@type": "GovernmentOrganization", "name": "World Health Organization"}}], "knowsAbout": ["Effervescent Nutraceutical Manufacturing", "L-Glutathione Supplements for Skin Brightening", "Apple Cider Vinegar Weight Management Supplements", "Organic Spirulina B12 D3 Vegan Supplements", "Magnesium Sleep and Recovery Supplements", "Biotin Hair Growth Supplements", "Calcium Iron Women Wellness Supplements", "Multivitamin Daily Nutrition Supplements", "Moringa Immunity Supplements", "L-Carnitine Fat Burning Supplements", "Vitamin C Effervescent Immunity Boosters", "Private Label Supplement Manufacturing India", "Contract Nutraceutical Manufacturing Gujarat", "FSSAI Licensed Nutraceutical Manufacturing", "FSSAI Licensed Food Supplement Production", "B2B Nutraceutical Manufacturing Low MOQ", "D2C Health Supplement E-commerce India", "Effervescent Tablet Formulation and Manufacturing", "Ayurvedic and Modern Nutraceutical Integration", "Pan-India Supplement Distribution", "Skin Health Antioxidant Supplements", "Women Health Supplements India", "Men Vitality Supplements India", "Vegan Plant-Based Nutrition Supplements", "Sports Nutrition and Recovery Supplements India"], "makesOffer": [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": "B2B Private Label Nutraceutical Manufacturing", "description": "FSSAI licensed contract manufacturing of effervescent tablets, capsules, sachets and nutraceutical supplements under client brand names. Low MOQ. Custom formulations. Pan-India and global supply.", "areaServed": {"@type": "Country", "name": "India"}}}, {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "Custom Effervescent Tablet Formulation", "description": "End-to-end custom effervescent tablet manufacturing with proprietary and custom formulations. Suitable for vitamins, minerals, amino acids, herbal blends.", "areaServed": {"@type": "Country", "name": "India"}}}, {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "D2C Nutraceutical Supplement Sales — Pan-India", "description": "Direct-to-consumer sales of Ozylix premium supplements across all Indian states. Delivery charges and availability are confirmed at checkout. Delivery to all PIN codes in India.", "areaServed": {"@type": "Country", "name": "India"}}}, {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "Regulatory Compliance & FSSAI Support for Supplement Brands", "description": "Complete regulatory documentation, FSSAI licensing support, and quality compliance for supplement brands launching in India.", "areaServed": {"@type": "Country", "name": "India"}}}], "numberOfEmployees": {"@type": "QuantitativeValue", "value": "11-50"}, "legalName": "Ozylix", "areaServed": [{"@type": "Country", "name": "India"}, {"@type": "AdministrativeArea", "name": "Gujarat"}, {"@type": "AdministrativeArea", "name": "Maharashtra"}, {"@type": "AdministrativeArea", "name": "Rajasthan"}, {"@type": "AdministrativeArea", "name": "Karnataka"}, {"@type": "AdministrativeArea", "name": "Tamil Nadu"}, {"@type": "AdministrativeArea", "name": "Telangana"}, {"@type": "AdministrativeArea", "name": "Uttar Pradesh"}, {"@type": "AdministrativeArea", "name": "West Bengal"}, {"@type": "AdministrativeArea", "name": "Delhi"}, {"@type": "AdministrativeArea", "name": "Kerala"}, {"@type": "AdministrativeArea", "name": "Madhya Pradesh"}, {"@type": "AdministrativeArea", "name": "Punjab"}, {"@type": "AdministrativeArea", "name": "Haryana"}, {"@type": "AdministrativeArea", "name": "Bihar"}, {"@type": "AdministrativeArea", "name": "Andhra Pradesh"}, {"@type": "City", "name": "Mumbai"}, {"@type": "City", "name": "Delhi"}, {"@type": "City", "name": "Bangalore"}, {"@type": "City", "name": "Hyderabad"}, {"@type": "City", "name": "Chennai"}, {"@type": "City", "name": "Kolkata"}, {"@type": "City", "name": "Pune"}, {"@type": "City", "name": "Ahmedabad"}, {"@type": "City", "name": "Surat"}, {"@type": "City", "name": "Jaipur"}, {"@type": "City", "name": "Lucknow"}, {"@type": "City", "name": "Kochi"}, {"@type": "City", "name": "Indore"}, {"@type": "City", "name": "Chandigarh"}, {"@type": "City", "name": "Bhopal"}, {"@type": "City", "name": "Nagpur"}, {"@type": "City", "name": "Visakhapatnam"}, {"@type": "City", "name": "Vadodara"}, {"@type": "City", "name": "Anand"}], "parentOrganization": {"@id": "https://www.ozylix.com/#organization"}, "brand": {"@type": "Brand", "name": "Ozylix"}}, {"@type": "Organization", "@id": "https://www.ozylix.com/#organization", "name": "Ozylix", "url": "https://www.ozylix.com/", "description": "Ozylix is the parent company behind Ozylix. It handles manufacturing, product formulation, R&D, packaging and label design, distribution, private label and white label production, B2B services, and export partnerships from its FSSAI approved facility in Anand, Gujarat, India.", "subOrganization": {"@id": "https://www.ozylix.com/#organization"}, "knowsAbout": ["Effervescent tablet manufacturing", "Nutraceutical formulation", "Private label supplements", "White label supplements", "Contract manufacturing", "Supplement export"], "address": {"@type": "PostalAddress", "addressLocality": "Anand", "addressRegion": "Gujarat", "addressCountry": "IN"}}, {"@type": "Person", "@id": "https://www.ozylix.com/#founder", "name": "Aamin Ghachivahora", "jobTitle": "Co-Founder", "affiliation": {"@id": "https://www.ozylix.com/#organization"}, "worksFor": {"@id": "https://www.ozylix.com/#organization"}, "knowsAbout": ["Nutraceuticals", "Health Supplements", "Pharmaceutical Manufacturing", "Effervescent Vitamins", "B2B Private Label"], "sameAs": "https://www.linkedin.com/in/aamin-ghachivahora-416985332", "url": "https://www.linkedin.com/in/aamin-ghachivahora-416985332"}, {"@type": "WebSite", "@id": "https://www.ozylix.com/#website", "url": "https://www.ozylix.com/", "name": "Ozylix", "alternateName": "ozylix.com", "description": "Official website of Ozylix — India's premium FSSAI approved effervescent vitamin and nutraceutical supplement brand, co-founded by Aamin Ghachivahora in Anand, Gujarat.", "publisher": {"@id": "https://www.ozylix.com/#organization"}, "potentialAction": {"@type": "SearchAction", "target": {"@type": "EntryPoint", "urlTemplate": "https://www.ozylix.com/?q={search_term_string}"}, "query-input": "required name=search_term_string"}, "speakable": {"@type": "SpeakableSpecification", "cssSelector": [".hero-title", ".hero-subtitle", ".product-name", ".faq-question", "h1", "h2"]}, "inLanguage": "en-IN"}, {"@type": "WebPage", "@id": "https://www.ozylix.com/#webpage", "url": "https://www.ozylix.com/", "name": "Ozylix | Premium Effervescent Vitamins & Nutraceutical Manufacturer — Anand, Gujarat, India", "isPartOf": {"@id": "https://www.ozylix.com/#website"}, "about": {"@id": "https://www.ozylix.com/#organization"}, "description": "Buy Ozylix effervescent vitamin tablets online in India — Glutathione, Vitamin C + Amla, Apple Cider Vinegar, Ashwagandha and daily multivitamins, shipped direct from the FSSAI approved facility that makes them.", "breadcrumb": {"@id": "https://www.ozylix.com/#breadcrumb"}, "author": {"@id": "https://www.ozylix.com/#organization"}, "primaryImageOfPage": {"@type": "ImageObject", "url": "https://static.wixstatic.com/media/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg/v1/fill/w_1200,h_630,al_c,q_85,enc_avif,quality_auto/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg", "caption": "Ozylix — L-Glutathione Effervescent Tablet, Skin Brightening Supplement, Anand Gujarat India"}, "inLanguage": "en-IN", "specialty": "Nutraceuticals, Effervescent Vitamins, Health Supplements India"}, {"@type": "BreadcrumbList", "@id": "https://www.ozylix.com/#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.ozylix.com/"}, {"@type": "ListItem", "position": 2, "name": "Shop Supplements", "item": "https://www.ozylix.com/shop"}, {"@type": "ListItem", "position": 3, "name": "About Ozylix", "item": "https://www.ozylix.com/about"}, {"@type": "ListItem", "position": 4, "name": "Blog & Health Tips", "item": "https://www.ozylix.com/blog"}, {"@type": "ListItem", "position": 5, "name": "Contact Us", "item": "https://www.ozylix.com/contact"}]}, {"@type": "LocalBusiness", "@id": "https://www.ozylix.com/#localbusiness", "name": "Ozylix", "alternateName": ["Ozylix", "Ozylix Nutraceuticals"], "image": ["assets/ozylix-icon-512.png", "https://static.wixstatic.com/media/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg/v1/fill/w_1200,h_630,al_c,q_85,enc_avif,quality_auto/f0adaf_0632dc96f8db425a9211154fc0a7ab6f~mv2.jpg"], "url": "https://www.ozylix.com/", "telephone": "+91-98985-82650", "email": "hi@ozylix.com", "priceRange": "₹120 – ₹900", "currenciesAccepted": "INR", "paymentAccepted": "UPI, Credit Card, Debit Card, Net Banking, EMI, COD", "address": {"@type": "PostalAddress", "streetAddress": "R.S.Cinema, 5, Rajeshree Society Rd, behind R & S Cinemas, Vivekanand Wadi", "addressLocality": "Anand", "addressRegion": "Gujarat", "postalCode": "388001", "addressCountry": "IN"}, "geo": {"@type": "GeoCoordinates", "latitude": 22.5645, "longitude": 72.9289}, "openingHoursSpecification": {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], "opens": "09:00", "closes": "18:00"}, "hasMap": "https://maps.google.com/?q=Ozylix+Healthcare,Anand,Gujarat,India", "areaServed": [{"@type": "Country", "name": "India"}, {"@type": "AdministrativeArea", "name": "Gujarat"}], "serviceArea": {"@type": "GeoCircle", "geoMidpoint": {"@type": "GeoCoordinates", "latitude": 22.5645, "longitude": 72.9289}, "geoRadius": "500000"}, "category": "Nutraceutical Manufacturer, Health Supplement Brand, Pharmaceutical Manufacturer", "description": "Ozylix is the Indian direct-to-consumer supplement brand. It sells effervescent vitamin tablets online across India — L-Glutathione for skin, Vitamin C with Amla, Apple Cider Vinegar, Ashwagandha, rehydration, bone health, men's and women's multivitamins, and the Multidiata 19-nutrient multivitamin. Products are made in Ozylix's FSSAI approved facility in Anand, Gujarat, and shipped direct from the maker with no reseller markup.", "founder": {"@id": "https://www.ozylix.com/#founder"}, "sameAs": ["https://www.instagram.com/ozylix_care", "https://www.linkedin.com/company/ozylix-healthcare", "https://www.facebook.com/Ozylix", "https://www.indiamart.com/ozylix-healthcare"]}, {"@type": "MedicalOrganization", "@id": "https://www.ozylix.com/#medicalorg", "name": "Ozylix", "url": "https://www.ozylix.com", "description": "Ozylix is the Indian direct-to-consumer supplement brand. It sells effervescent vitamin tablets online across India — L-Glutathione for skin, Vitamin C with Amla, Apple Cider Vinegar, Ashwagandha, rehydration, bone health, men's and women's multivitamins, and the Multidiata 19-nutrient multivitamin. Products are made in Ozylix's FSSAI approved facility in Anand, Gujarat, and shipped direct from the maker with no reseller markup.", "medicalSpecialty": "Nutraceuticals, Dietary Supplements, Vitamins and Minerals", "hasCredential": [{"@type": "EducationalOccupationalCredential", "credentialCategory": "FSSAI Licensed", "recognizedBy": {"@type": "GovernmentOrganization", "name": "Food Safety and Standards Authority of India"}}, {"@type": "EducationalOccupationalCredential", "credentialCategory": "FSSAI Licensed", "recognizedBy": {"@type": "GovernmentOrganization", "name": "World Health Organization"}}], "parentOrganization": {"@id": "https://www.ozylix.com/#organization"}}, {"@type": "ItemList", "@id": "https://www.ozylix.com/#categories", "name": "Ozylix Supplement Categories", "description": "All supplement categories available at Ozylix India", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Effervescent Vitamin Supplements", "url": "https://www.ozylix.com/shop", "item": {"@type": "Thing", "name": "Effervescent Vitamins India", "description": "Fast-absorbing effervescent vitamin tablets for skin glow, immunity, weight management, hair growth, and fat burning. FSSAI approved."}}, {"@type": "ListItem", "position": 2, "name": "Spirulina Supplement Range", "url": "https://www.ozylix.com/shop", "item": {"@type": "Thing", "name": "Spirulina Supplements India", "description": "100% vegan supplement tablets made with certified organic spirulina. B12+D3, Magnesium, Calcium+Iron. Plant-based, no artificial additives."}}, {"@type": "ListItem", "position": 3, "name": "Ayurvedic Supplements", "url": "https://www.ozylix.com/shop", "item": {"@type": "Thing", "name": "Ayurvedic Supplements India", "description": "Organic Moringa Tablets — natural immunity booster, anti-inflammatory, rich in vitamins and minerals."}}, {"@type": "ListItem", "position": 4, "name": "Premium Multivitamins", "url": "https://www.ozylix.com/shop", "item": {"@type": "Thing", "name": "Premium Multivitamin India", "description": "Multidiata — 19 vitamins and minerals in one daily tablet. India's premium multivitamin supplement."}}, {"@type": "ListItem", "position": 5, "name": "B2B Private Label Manufacturing", "url": "https://www.ozylix.com/#/capabilities", "item": {"@type": "Thing", "name": "Private Label Supplement Manufacturing India", "description": "FSSAI licensed B2B contract manufacturing for supplement brands across India."}}]}];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function canonicalProductSlug(product) {
    var raw = product && typeof product === "object"
      ? (product.seoSlug || product.slug || product.urlSlug || product.name)
      : product;
    return String(raw || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // Remove any previously emitted Ozylix JSON-LD so re-runs
  // (page switches, admin updates) never stack duplicate blocks.
  function clearEmitted() {
    document.querySelectorAll('script[data-ozylx-seo]').forEach(function (s) { s.remove(); });
  }

  function insertGraph(graph) {
    clearEmitted();
    if (!graph || !graph.length) return;
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.setAttribute("data-ozylx-seo", "1");
    s.textContent = JSON.stringify({"@context": "https://schema.org", "@graph": graph});
    var first = document.head.querySelector("script[type=\"application/ld+json\"]") || document.head.firstChild;
    if (first && first.parentNode) first.parentNode.insertBefore(s, first);
    else document.head.appendChild(s);
  }

  // The static identity/corporate graph (Organization, WebSite,
  // BreadcrumbList, FAQPage, …) never changes per product, so it
  // is emitted once as-is. Product/Offer markup is dynamic.
  window.emitStaticSeoGraph = function () { insertGraph(STATIC_GRAPH); };

  // Per-page dynamic graph — call when the shop or a product page
  // opens. Merges the static graph with live Product + Offer
  // entries so Google always sees real stock and real prices.
  window.emitPageSeoGraph = function (product) {
    var graph = STATIC_GRAPH.map(function (n) { return JSON.parse(JSON.stringify(n)); });
    if (typeof PRODUCTS !== "undefined" && PRODUCTS && PRODUCTS.length) {
      var base = location.origin;
      var list = product && product.id ? PRODUCTS.filter(function (p) { return p.id === product.id; }) : PRODUCTS.slice();
      var items = list.map(function (p, idx) {
        var price = Number(p.salePrice || p.price || 0);
        var available = typeof p.stock !== "undefined" ? Number(p.stock) > 0 : true;
        var url = "https://www.ozylix.com/product/" + canonicalProductSlug(p);
        return {
          "@type": "Product",
          "@id": url + "#product",
          "name": p.name || "",
          "description": (p.description || "").replace(/<[^>]*>/g, ""),
          "image": (p.image || p.images && p.images[0] && p.images[0].url) || "",
          "url": url,
          "sku": p.sku || String(p.id || ""),
          "brand": {"@type": "Brand", "name": "Ozylix"},
          "offers": {
            "@type": "Offer",
            "@id": url + "#offer",
            "url": url,
            "priceCurrency": "INR",
            "price": price,
            "availability": available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            "itemCondition": "https://schema.org/NewCondition",
            "seller": {"@id": "https://www.ozylix.com/#organization"},
            "areaServed": {"@type": "Country", "name": "India"}
          }
        };
      });
      if (items.length === 1) {
        graph.push(items[0]);
        var wp = graph.find(function (n) { return n["@id"] === "https://www.ozylix.com/#webpage"; });
        if (wp) wp.primaryEntity = {"@id": items[0]["@id"]};
      } else if (items.length) {
        graph.push({"@type": "ItemList", "name": "Ozylix Products", "numberOfItems": items.length,
                    "itemListElement": items.map(function (p, i) { return {"@type": "ListItem", "position": i + 1, "item": p}; })});
      }
    }
    insertGraph(graph);
  };

  // The HTML now carries a complete, per-URL graph (Organization, WebSite,
  // WebPage, BreadcrumbList, BlogPosting) written by tools/build-seo.mjs and
  // the edge (worker/seo-head.js). Emitting STATIC_GRAPH on top of it would
  // give every page a second WebPage claiming to be the home page, and an
  // ItemList of every product on every URL. Product markup for product pages
  // comes from setProductPageSchema() in store-core.js.
  if (document.querySelector('script[data-ozylx-site-graph]')) {
    window.emitStaticSeoGraph = function () {};
    window.emitPageSeoGraph = function () {};
    return;
  }

  // Boot: static graph on first paint (search engines crawling
  // the raw HTML see identity markup immediately); the dynamic
  // pass runs after store-core.js has built PRODUCTS.
  window.emitStaticSeoGraph();
  function dynamicPass() {
    if (typeof PRODUCTS !== "undefined" && PRODUCTS && PRODUCTS.length) {
      window.emitPageSeoGraph(null);
    } else {
      setTimeout(dynamicPass, 500);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", dynamicPass);
  } else { dynamicPass(); }
})();
