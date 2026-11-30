/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const markets = app.findCollectionByNameOrId("markets");
  const marketData = [
    { name: "Ariaria International Market", slug: "ariaria", location: "Aba, Abia State", description: "<p>One of West Africa's largest markets, known for shoes, clothing and electronics.</p>", isSample: true },
    { name: "Ekeoha Shopping Centre", slug: "ekeoha", location: "Aba, Abia State", description: "<p>A central shopping centre for electronics, phones and accessories.</p>", isSample: true },
    { name: "Ngwa Road Market", slug: "ngwa-road", location: "Aba, Abia State", description: "<p>A busy market for provisions, building materials and household goods.</p>", isSample: true },
  ];
  for (const d of marketData) {
    const r = new Record(markets);
    r.set("name", d.name);
    r.set("slug", d.slug);
    r.set("location", d.location);
    r.set("description", d.description);
    r.set("isSample", d.isSample);
    app.save(r);
  }

  const categories = app.findCollectionByNameOrId("categories");
  const catData = ["Electronics","Phones & Accessories","Shoes","Bags","Fashion","Furniture","Beauty","Home & Living","Building Materials","Provisions","Machinery"];
  for (let i = 0; i < catData.length; i++) {
    const r = new Record(categories);
    r.set("name", catData[i]);
    r.set("slug", catData[i].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    r.set("sortOrder", i);
    app.save(r);
  }
}, (app) => {
  try {
    for (const slug of ["ariaria","ekeoha","ngwa-road"]) {
      const r = app.findFirstRecordByData("markets", "slug", slug);
      app.delete(r);
    }
  } catch (e) {}
  try {
    for (const name of ["Electronics","Phones & Accessories","Shoes","Bags","Fashion","Furniture","Beauty","Home & Living","Building Materials","Provisions","Machinery"]) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const r = app.findFirstRecordByData("categories", "slug", slug);
      app.delete(r);
    }
  } catch (e) {}
});
