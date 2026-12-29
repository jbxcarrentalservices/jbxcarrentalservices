/* JBX PUBLIC PRICING — shared with the management app */
(function () {
  "use strict";
  const SUPABASE_URL = "https://ihfqzaavryfpckurahrf.supabase.co";
  const SUPABASE_KEY = "sb_publishable_w2ifTQcvTlUrCUfCB2lALg_s1asxDsI";
  const SETTINGS_ID = "00000000-0000-0000-0000-000000000001";

  const DEFAULTS = {
    config: { carWashFee: 200, lateNightFee: 100, perKmRate: 25 },
    vehicles: [
      { key:"vios", name:"Toyota Vios XLE AT (5-Seater)", halfDay:1300,
        groups:{A:1800,B:2300,C:2500,D:3000},
        excess:{1:200,2:400,3:600,4:800,5:1000,6:1000,7:1000,8:1000,9:1000,10:1000,11:1000,12:1000,13:1200,14:1400,15:1600,16:1800,17:1800,18:1800,19:1800,20:1800,21:1800,22:1800,23:1800},
        promotions:{carWashDays:4,freeDeliveryDays:5,freePickupDays:6} },
      { key:"xpander", name:"Mitsubishi Xpander GLX AT (7-Seater)", halfDay:1700,
        groups:{A:2500,B:3000,C:3200,D:3700},
        excess:{1:250,2:500,3:750,4:1000,5:1250,6:1500,7:1500,8:1500,9:1500,10:1500,11:1500,12:1500,13:1750,14:2000,15:2250,16:2500,17:2500,18:2500,19:2500,20:2500,21:2500,22:2500,23:2500},
        promotions:{carWashDays:3,freeDeliveryDays:4,freePickupDays:5} }
    ],
    destinationGroups:{
      A:"Metro Manila, Batangas, Cavite, Rizal, Pampanga, Bataan, Tarlac, Nueva Ecija, Bulacan, Laguna, Zambales",
      B:"Pangasinan, Nueva Vizcaya, Quirino, La Union, Benguet, Quezon, Camarines Norte, Aurora",
      C:"Ilocos Sur, Ifugao, Mountain Province, Isabela, Abra, Kalinga, Camarines Sur",
      D:"Ilocos Norte, Apayao, Cagayan, Albay, Sorsogon"
    },
    deliveryFees:{"Parañaque":200,"Taguig":250,"Muntinlupa":275,"Pasay":300,"Las Piñas":375,"Makati":325,"Pateros":325,"Taytay":400,"Manila":500,"Cainta":500,"Quezon City":700},
    discountTiers:[{days:10,percent:5,enabled:true},{days:20,percent:10,enabled:true}],
    freeDayRule:{enabled:true,rentalDaysPerFreeDay:7},
    seasonalRates:[]
  };

  const deep = value => JSON.parse(JSON.stringify(value));
  const mergeSettings = incoming => {
    const s = {...deep(DEFAULTS), ...(incoming || {})};
    s.config = {...DEFAULTS.config, ...(incoming?.config || {})};
    s.vehicles = DEFAULTS.vehicles.map(d => {
      const v = (incoming?.vehicles || []).find(x => x.key === d.key) || {};
      return {...d,...v,groups:{...d.groups,...(v.groups||{})},
        excess:{...d.excess,...(v.excess||{})},
        promotions:{...d.promotions,...(v.promotions||{})}};
    });
    s.destinationGroups = {...DEFAULTS.destinationGroups,...(incoming?.destinationGroups||{})};
    s.deliveryFees = {...DEFAULTS.deliveryFees,...(incoming?.deliveryFees||{})};
    s.discountTiers = Array.isArray(incoming?.discountTiers) ? incoming.discountTiers : deep(DEFAULTS.discountTiers);
    s.freeDayRule = {...DEFAULTS.freeDayRule,...(incoming?.freeDayRule||{})};
    s.seasonalRates = Array.isArray(incoming?.seasonalRates) ? incoming.seasonalRates : [];
    return s;
  };

  window.JBX_PRICING = mergeSettings(null);
  window.JBX_PRICING_SOURCE = "defaults";
  window.JBX_PRICING_ERROR = null;

  function parseGroupLocations() {
    const groups = {};
    for (const [key, value] of Object.entries(window.JBX_PRICING.destinationGroups || {})) {
      groups[key] = String(value || "").split(",").map(x => x.trim()).filter(Boolean);
    }
    return groups;
  }
  function applyLegacyGlobals() {
    const g = parseGroupLocations();
    window.GROUP_A = g.A || [];
    window.GROUP_B = g.B || [];
    window.GROUP_C = g.C || [];
    window.GROUP_D = g.D || [];
    window.VEHICLES = {};
    window.PROMOS = {};
    for (const v of window.JBX_PRICING.vehicles) {
      window.VEHICLES[v.key] = {name:v.name,halfDay:v.halfDay,regular:{
        groupA:v.groups.A,groupB:v.groups.B,groupC:v.groups.C,groupD:v.groups.D}};
      window.PROMOS[v.key] = {
        freeCarWashDays:Number(v.promotions.carWashDays)||0,
        freeDeliveryDays:Number(v.promotions.freeDeliveryDays)||0,
        freePickupDays:Number(v.promotions.freePickupDays)||0
      };
    }
  }
  applyLegacyGlobals();

  window.JBX_PRICING_READY = (async function () {
    try {
      if (!window.supabase?.createClient) throw new Error("Supabase client library did not load.");
      const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const {data,error} = await client.from("rental_pricing_settings")
        .select("settings").eq("id",SETTINGS_ID).maybeSingle();
      if (error) throw error;
      if (data?.settings && Object.keys(data.settings).length) {
        window.JBX_PRICING = mergeSettings(data.settings);
        window.JBX_PRICING_SOURCE = "supabase";
        applyLegacyGlobals();
      }
    } catch (error) {
      window.JBX_PRICING_ERROR = error;
      console.error("JBX live pricing could not be loaded; using built-in defaults.",error);
    }
    window.dispatchEvent(new CustomEvent("jbx-pricing-ready",{detail:{
      source:window.JBX_PRICING_SOURCE,error:window.JBX_PRICING_ERROR
    }}));
    return window.JBX_PRICING;
  })();

  function groupForProvince(province) {
    const groups = parseGroupLocations();
    for (const key of ["A","B","C","D"]) if ((groups[key]||[]).includes(province)) return key;
    return null;
  }
  function dateMatchesSeason(rule, dateValue) {
    if (!rule.enabled || !dateValue || !rule.startDate || !rule.endDate) return false;
    const date = new Date(dateValue + "T12:00:00");
    if (Number.isNaN(date.getTime())) return false;
    if (rule.yearly) {
      const md = dateValue.slice(5);
      const start = rule.startDate.slice(5), end = rule.endDate.slice(5);
      return start <= end ? md >= start && md <= end : md >= start || md <= end;
    }
    return dateValue >= rule.startDate && dateValue <= rule.endDate;
  }
  window.getJBXDailyRate = function(vehicle, province, pickupDate) {
    const v = window.JBX_PRICING.vehicles.find(x=>x.key===vehicle);
    const group = groupForProvince(province);
    if (!v || !group) return 0;
    const season = (window.JBX_PRICING.seasonalRates||[]).find(r =>
      r.vehicleKey===vehicle && r.group===group && dateMatchesSeason(r,pickupDate));
    return Number(season ? season.rate : v.groups[group]) || 0;
  };
  window.getRentalRate = function(vehicle, rentalType, province, pickupDate) {
    const v = window.JBX_PRICING.vehicles.find(x=>x.key===vehicle);
    if (!v) return 0;
    if (rentalType === "half") return groupForProvince(province)==="A" ? Number(v.halfDay)||0 : 0;
    return window.getJBXDailyRate(vehicle,province,pickupDate);
  };
  window.isHalfDayAvailable = province => groupForProvince(province)==="A";
  window.calculateDeliveryFee = (method,city) => method==="delivery" ? Number(window.JBX_PRICING.deliveryFees?.[city])||0 : 0;
  window.calculatePickupFee = (method,city) => method==="pickup" ? Number(window.JBX_PRICING.deliveryFees?.[city])||0 : 0;
  window.calculateLateNightFee = time => {
    if (!time) return 0;
    const hour = parseInt(time.split(":")[0],10);
    return (hour>=22 || hour<4) ? Number(window.JBX_PRICING.config.lateNightFee)||0 : 0;
  };
  window.formatPeso = value => "₱" + Number(value||0).toLocaleString("en-PH");
  applyLegacyGlobals();
})();
