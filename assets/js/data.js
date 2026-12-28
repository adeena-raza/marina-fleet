/* Marina Fleet — static catalogue data.
   The first three vessels are from the original site. The last three are
   additions so the fleet filters have something to filter; delete or edit
   freely (set `img` to a photo URL to replace the gradient placeholder). */
window.MF_DATA = {
  vessels: [
    { id:'blue-horizon', name:'The Blue Horizon', type:'yacht', typeLabel:'Motor Yacht',
      spec:'85ft Luxury Motor Yacht • 12 Guests • 4 Cabins', length:85, guests:12, rate:1200,
      badge:'Premium', badgeColor:'#2563eb', icon:'fa-ship',
      img:'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?q=80&w=2070&auto=format&fit=crop',
      features:['Professional Crew & Chef','Jetskis & Water Toys','Full Audio System'],
      about:'Our flagship motor yacht for celebrations and long weekends on the water, crewed by a captain, chef and stewardess.',
      base:'available' },
    { id:'island-hopper', name:'Island Hopper', type:'catamaran', typeLabel:'Catamaran',
      spec:'45ft Lagoon Catamaran • 20 Guests • Open Deck', length:45, guests:20, rate:650,
      badge:'Best Value', badgeColor:'#f97316', icon:'fa-sailboat',
      img:'https://images.stockcake.com/public/8/a/1/8a17d3dc-84b8-4706-bef6-2e4088627c53_large/luxurious-yacht-twilight-stockcake.jpg',
      features:['Large Trampoline Area','Snorkeling Gear Included','BBQ Station Onboard'],
      about:'A stable, social catamaran with a wide open deck. The best value for large groups, snorkel stops and sunset BBQs.',
      base:'charter' },
    { id:'marlin-hunter', name:'Marlin Hunter', type:'fishing', typeLabel:'Sport Fisher',
      spec:'38ft Center Console • 6 Anglers • Twin 300HP', length:38, guests:6, rate:450,
      badge:'Pro Sport', badgeColor:'#059669', icon:'fa-fish',
      img:'https://images.unsplash.com/photo-1540946485063-a40da27545f8?q=80&w=2070&auto=format&fit=crop',
      features:['Premium Fishing Tackle','Live Bait & Ice','Garmin SONAR Technology'],
      about:'Purpose-built for offshore trolling for Marlin, Mahi-Mahi and Wahoo with a licensed, local captain.',
      base:'available' },
    { id:'sea-breeze', name:'Sea Breeze', type:'catamaran', typeLabel:'Sailing Sloop',
      spec:'52ft Sailing Sloop • 10 Guests • 3 Cabins', length:52, guests:10, rate:520,
      badge:'Classic', badgeColor:'#4f46e5', icon:'fa-sailboat',
      img:'https://images.unsplash.com/photo-1683611843032-0890bdd992de?q=80&w=2070&auto=format&fit=crop',
      features:['Licensed Skipper','Sunset Sailing Route','Snorkel Kit & Towels'],
      about:'Quiet, wind-powered cruising for guests who prefer the sound of the sea to the sound of an engine.',
      base:'available' },
    { id:'wave-runner', name:'Wave Runner', type:'sport', typeLabel:'Sport Boat',
      spec:'32ft Sport Boat • 8 Guests • Twin 350HP', length:32, guests:8, rate:380,
      badge:'Adrenaline', badgeColor:'#e11d48', icon:'fa-water',
      img:'https://images.unsplash.com/photo-1673878391998-50a50a51977b?q=80&w=2070&auto=format&fit=crop',
      features:['Wakeboard Tower','Tubes & Sub-winging','Premium Audio'],
      about:'Our specialised towing boat for wakeboarding, sub-winging and high-speed fun.',
      base:'maintenance' },
    { id:'majesty', name:'Majesty', type:'yacht', typeLabel:'Mega-Yacht',
      spec:'120ft Mega-Yacht • 24 Guests • 8 Cabins', length:120, guests:24, rate:3800,
      badge:'Flagship', badgeColor:'#1e293b', icon:'fa-ship',
      img:'https://images.unsplash.com/photo-1598737285721-29346a5c9278?q=80&w=2070&auto=format&fit=crop',
      features:['Full Crew, Chef & Sommelier','Tender & Jetskis','Sun Deck Lounge & Spa'],
      about:'The largest vessel in the fleet, for weddings, corporate retreats and multi-day expeditions.',
      base:'available' }
  ],
  addons: [
    { id:'catering', name:'Gourmet catering', desc:'Per guest', price:35, per:'guest', icon:'fa-utensils' },
    { id:'photo',    name:'Photographer',     desc:'Full trip',  price:300, per:'trip',  icon:'fa-camera' },
    { id:'toys',     name:'Water toys pack',  desc:'Paddleboards, tubes, snorkel', price:150, per:'trip', icon:'fa-person-swimming' },
    { id:'bar',      name:'Premium bar',      desc:'Per guest',  price:45, per:'guest', icon:'fa-champagne-glasses' }
  ],
  taxRate: 0.06,
  slots: ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'],
  packages: [
    { id:'coastal', name:'Coastal Cruise',            hours:4,  price:1800, cap:12, inc:'Snacks, Soft Drinks, Towels' },
    { id:'fishing', name:'Full-Day Offshore Fishing', hours:8,  price:3200, cap:6,  inc:'Bait, Gear, Licensing, Cleaning' },
    { id:'sunset',  name:'Sunset Champagne Tour',     hours:2,  price:950,  cap:10, inc:'2 Bottles Champagne, Charcuterie' },
    { id:'island',  name:'Island Overnight',          hours:24, price:5500, cap:6,  inc:'Full Meals, Private Chef, Toys' }
  ],
  faqs: [
    { cat:'Booking', q:'What is included in the charter price?', a:'Our standard pricing includes the vessel, a licensed captain, fuel for a predetermined route, bottled water, ice, and safety equipment. For luxury yachts, a stewardess is usually included. Catering and alcohol are available as add-ons.' },
    { cat:'Fishing', q:'Do I need a fishing license?', a:'No. When you book a fishing charter with Marina Fleet, our commercial license covers everyone on board. We also provide all the necessary rods, reels, and bait.' },
    { cat:'Weather', q:'What happens if the weather is bad?', a:'Safety is our top priority. If the Captain deems conditions unsafe (high winds, thunderstorms), we will offer a full refund or a reschedule at no extra cost. Light rain usually does not cancel a trip.' },
    { cat:'Booking', q:'How do I book a vessel?', a:'Create a free member account, choose a vessel from the Fleet page and pick your date, start time and duration. Availability is checked against existing bookings as you choose, and you receive a booking reference instantly.' },
    { cat:'Booking', q:'Can I cancel or change my booking?', a:'Yes. From your member dashboard you can cancel any upcoming trip. Changes made more than 48 hours before departure are free of charge.' },
    { cat:'Onboard', q:'Can I bring my own food and drinks?', a:'Absolutely. Coolers are welcome on all vessels. Glass is restricted on sport boats and catamarans, and our catering add-on is available if you prefer us to handle everything.' },
    { cat:'Onboard', q:'Are children allowed on board?', a:'Yes. All vessels carry child-sized life jackets on request. Please tell us the ages of children when booking so the crew can prepare.' },
    { cat:'Weather', q:'Where can I see current sea conditions?', a:'The live conditions panel on the home page and member dashboard shows wind, wave height and visibility for the marina, updated continuously.' }
  ]
};
