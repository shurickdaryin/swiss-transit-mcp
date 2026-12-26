import { t as __esmMin } from "./rolldown-runtime.mjs";

// src/ga-data.json
var edition, until, source, operators;
function init_ga_data() {
	return (init_ga_data = __esmMin((() => {
		edition = "2026-12-13";
		until = "2027-12-11";
		source = "https://www.allianceswisspass.ch/awb";
		operators = {
			"811": {
				"name": "Autobus AG Liestal",
				"rows": [["", true]]
			},
			"812": {
				"name": "Auto AG Rothenburg",
				"rows": [["", true]]
			},
			"841": {
				"name": "Auto AG Schwyz",
				"rows": [["", true]]
			},
			"816": {
				"name": "Auto AG Uri",
				"rows": [["Seedorf UR, Bolzbach - Flüelen - Altdorf - Göschenen/Andermatt / Altdorf - Urigen", true], ["Seedorf UR, Bolzbach - Isental / Göschenen - Göscheneralp / Urigen - Linthal / Amsteg - Bristen", true]]
			},
			"22": {
				"name": "Appenzeller Bahnen AG",
				"rows": [["", true], ["Rorschach - Heiden / Rheineck-Walzenhausen / St. Gallen – Trogen", true]]
			},
			"262": {
				"name": "Aletsch Bahnen AG",
				"rows": [["Zubringerlinien Bettmeralp/Riederalp/Fiescheralp", true], ["", false]]
			},
			"266": {
				"name": "Aletsch Bahnen AG",
				"rows": [["Fiescheralp – Eggishorn", false]]
			},
			"755": {
				"name": "Autobusbetrieb Freienbach",
				"rows": [["", true]]
			},
			"862": {
				"name": "Autolinee Bleniesi SA",
				"rows": [["", true]]
			},
			"179": {
				"name": "Ägerisee Schifffahrt AG",
				"rows": [["", true]]
			},
			"813": {
				"name": "AFA Bus AG",
				"rows": [["", true]]
			},
			"118": {
				"name": "Elektrischer Personenaufzug Matte-Plattform AG",
				"rows": [["", true]]
			},
			"736": {
				"name": "AMSA - Autolinea Mendrisiense SA",
				"rows": [["", true]]
			},
			"819": {
				"name": "Rottal Auto AG",
				"rows": [["", true]]
			},
			"858": {
				"name": "Società Autolinee Regionali Luganesi",
				"rows": [["", true]]
			},
			"856": {
				"name": "Autobetrieb Sernftal AG",
				"rows": [["", true]]
			},
			"888": {
				"name": "Autotransports Sion-Grône-Sierre",
				"rows": [["", false]]
			},
			"870": {
				"name": "Aare Seeland mobil AG Automobildienste",
				"rows": [["", true]]
			},
			"38": {
				"name": "Aare Seeland mobil AG",
				"rows": [["", true]]
			},
			"128": {
				"name": "Aare Seeland mobil AG",
				"rows": [["", true]]
			},
			"56": {
				"name": "Aare Seeland mobil AG",
				"rows": [["", true]]
			},
			"81": {
				"name": "Aare Seeland mobil AG",
				"rows": [["", true]]
			},
			"251": {
				"name": "Andermatt-Sedrun Sport AG",
				"rows": [["", false]]
			},
			"723": {
				"name": "Aargau Verkehr AG (AVA)",
				"rows": [["", true]]
			},
			"899": {
				"name": "Aargau Verkehr AG (AVA)",
				"rows": [["", true]]
			},
			"31": {
				"name": "Aargau Verkehr AG (AVA)",
				"rows": [["", true]]
			},
			"41": {
				"name": "Aargau Verkehr AG (AVA)",
				"rows": [["", true]]
			},
			"96": {
				"name": "Aargau Verkehr AG (AVA)",
				"rows": [["", true]]
			},
			"731": {
				"name": "Société anonyme des auto-transports de la Vallée de Joux A.V.J.",
				"rows": [["", true]]
			},
			"832": {
				"name": "Autobetrieb Weesen-Amden",
				"rows": [["", true]]
			},
			"602": {
				"name": "Bergbahnen Adelboden AG",
				"rows": [["", true]]
			},
			"603": {
				"name": "Bergbahnen Adelboden AG",
				"rows": [["Gilbach, des Alpes - Geils", false]]
			},
			"800": {
				"name": "Bergbahnen Adelboden AG",
				"rows": [["", false]]
			},
			"107": {
				"name": "Bürgenstock Bahn AG",
				"rows": [["", false]]
			},
			"840": {
				"name": "Busbetrieb Aarau AG (BBA)",
				"rows": [["", true]]
			},
			"697": {
				"name": "Bus Ostschweiz AG",
				"rows": [["", true]]
			},
			"205": {
				"name": "Bergbahnen Beckenried-Emmetten AG",
				"rows": [["", true]]
			},
			"265": {
				"name": "Bergbahnen Flumserberg AG",
				"rows": [["Tannenboden - Maschgenkamm", false]]
			},
			"257": {
				"name": "Bergbahnen Wildhaus AG",
				"rows": [["", false]]
			},
			"236": {
				"name": "Bergbahnen Chur-Dreibündenstein AG",
				"rows": [["", false]]
			},
			"225": {
				"name": "Bergbahnen Destination Gstaad AG",
				"rows": [["", false]]
			},
			"282": {
				"name": "Bergbahnen Engstligenalp AG",
				"rows": [["", false]]
			},
			"114": {
				"name": "Bahnen Engelberg-Trübsee-Titlis AG",
				"rows": [["", false]]
			},
			"275": {
				"name": "Weisse Arena Bergbahnen AG",
				"rows": [["FlemX (Flims-Cassons/Nagens Sura)", false]]
			},
			"7078": {
				"name": "Busbetrieb Gemeinde Bergün",
				"rows": [["", false]]
			},
			"201": {
				"name": "Firstbahn AG",
				"rows": [["", false]]
			},
			"894": {
				"name": "BGU Busbetrieb Grenchen und Umgebung AG",
				"rows": [["Grenchen", false], ["", true]]
			},
			"315": {
				"name": "Bergbahnen Hohsaas AG",
				"rows": [["", false]]
			},
			"871": {
				"name": "Busland AG",
				"rows": [["Burgdorf", true], ["", true]]
			},
			"872": {
				"name": "Busland AG Berg",
				"rows": [["", true]]
			},
			"32": {
				"name": "Bergbahn Lauterbrunnen-Mürren AG",
				"rows": [["", true]]
			},
			"500": {
				"name": "BLS/SBB Thun-Brig/-Interlaken",
				"rows": [["", true]]
			},
			"34": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"183": {
				"name": "BLS Schifffahrt AG",
				"rows": [["", true]]
			},
			"45": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"52": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"62": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"76": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"192": {
				"name": "BLS Schifffahrt AG",
				"rows": [["", true]]
			},
			"92": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"608": {
				"name": "BLS AG",
				"rows": [["", true]]
			},
			"37": {
				"name": "Baselland-Transport AG",
				"rows": [["", true]]
			},
			"810": {
				"name": "Genossenschaft Busbetrieb Lichtensteig-Wattwil-Ebnat-Kappel",
				"rows": [["", true]]
			},
			"307": {
				"name": "Bergbahnen Meiringen-Hasliberg AG",
				"rows": [["Zubringerbahn Meiringen – Hasliberg Reuti", true], ["", false]]
			},
			"35": {
				"name": "Berner-Oberland-Bahnen AG",
				"rows": [["", true]]
			},
			"140": {
				"name": "Berner-Oberland-Bahnen AG",
				"rows": [["", false]]
			},
			"793": {
				"name": "Busbetrieb Olten-Gösgen-Gäu AG",
				"rows": [["", true]]
			},
			"138": {
				"name": "Bus Ostschweiz AG",
				"rows": [["alle Linien bis Schweizer Grenze", true]]
			},
			"609": {
				"name": "Comune di Personico",
				"rows": [["", true]]
			},
			"104": {
				"name": "Brienz-Rothorn-Bahn AG",
				"rows": [["", false]]
			},
			"772": {
				"name": "Busbetrieb Rapperswil-Eschenbach-Rüti ZH",
				"rows": [["", true]]
			},
			"105": {
				"name": "Braunwald-Standseilbahn AG",
				"rows": [["", true]]
			},
			"714": {
				"name": "Bus Sierrois",
				"rows": [["", true]]
			},
			"283": {
				"name": "Bergbahnen Sörenberg AG",
				"rows": [["", false]]
			},
			"360": {
				"name": "Bodensee Schiffsbetriebe GmbH",
				"rows": [["Romanshorn – Friedrichshafen", true]]
			},
			"361": {
				"name": "Bodensee Schiffsbetriebe GmbH",
				"rows": [["Rorschach – Wasserburg – Lindau", false]]
			},
			"182": {
				"name": "Bielersee-Schifffahrts-Gesellschaft AG",
				"rows": [["", true]]
			},
			"883": {
				"name": "Busbetrieb Solothurn Grenchen und Umgebung",
				"rows": [["", true]]
			},
			"713": {
				"name": "Bus urbain de Martigny",
				"rows": [["", true]]
			},
			"766": {
				"name": "Bus und Service AG",
				"rows": [
					["", true],
					["Linie 3", true],
					["Skibus Grüsch-Danusa", false]
				]
			},
			"815": {
				"name": "Bus und Service AG (Engadin)",
				"rows": [["", true]]
			},
			"823": {
				"name": "Basler Verkehrs-Betriebe",
				"rows": [["", true]]
			},
			"777": {
				"name": "Busbetrieb Wollerau-Samstagern",
				"rows": [["", true]]
			},
			"212": {
				"name": "Téléphérique Chalais-Vercorin SA",
				"rows": [["", true]]
			},
			"621": {
				"name": "Communauté de communes pays d'Evian - vallée d'Abondance",
				"rows": [["Réseau bus Evian", false]]
			},
			"184": {
				"name": "CGN SA",
				"rows": [["", true]]
			},
			"286": {
				"name": "Cardada Impianti Turistici SA",
				"rows": [["", false]]
			},
			"43": {
				"name": "Compagnie des Chemins de fer du Jura SA",
				"rows": [["", true]]
			},
			"833": {
				"name": "Service d'automobiles CJ",
				"rows": [["", true], ["St-Imier - Chasseral", false]]
			},
			"353": {
				"name": "Deutsche Bahn AG",
				"rows": [["Schaffhausen – Thayngen / – Erzingen (Baden)", true]]
			},
			"164": {
				"name": "Dolderbahn Betriebs AG",
				"rows": [["", true]]
			},
			"160": {
				"name": "Dampfbahn Furka Bergstrecke AG",
				"rows": [["", false]]
			},
			"159": {
				"name": "Drahtseilbahn Interlaken-Heimwehfluh AG",
				"rows": [["", false]]
			},
			"119": {
				"name": "Drahtseilbahn Marzili-Stadt Bern AG",
				"rows": [["", true]]
			},
			"203": {
				"name": "Brunni-Bahnen Engelberg AG",
				"rows": [["", true]]
			},
			"49": {
				"name": "Società per le Ferrovie Autolinee Regionali Ticinesi SA (FART)",
				"rows": [["", true]]
			},
			"817": {
				"name": "Società per le Ferrovie Autolinee Regionali Ticinesi SA (FART)",
				"rows": [["", true]]
			},
			"46": {
				"name": "Forchbahn AG",
				"rows": [["", true]]
			},
			"196": {
				"name": "Zürichsee-Fähre Horgen-Meilen AG",
				"rows": [["", true]]
			},
			"47": {
				"name": "Ferrovie Luganesi SA",
				"rows": [["", true]]
			},
			"116": {
				"name": "Società Funicolare Cassarate-Monte Brè",
				"rows": [["", false]]
			},
			"210": {
				"name": "Funivia Monte Lema SA",
				"rows": [["", false]]
			},
			"423": {
				"name": "Ferrovie Italiane dello Stato",
				"rows": [["", true]]
			},
			"261": {
				"name": "Gstaad 3000 AG",
				"rows": [["", false]]
			},
			"122": {
				"name": "Gurtenbahn Bern AG",
				"rows": [["", true]]
			},
			"501": {
				"name": "Gemeinschaft Visp-Brig",
				"rows": [["Visp – Brig", false]]
			},
			"121": {
				"name": "Gornergrat Bahn AG",
				"rows": [["", false]]
			},
			"312": {
				"name": "Gondelbahn Grindelwald-Männlichen AG",
				"rows": [["", false]]
			},
			"323": {
				"name": "Gondelbahn Kandersteg-Oeschinensee AG",
				"rows": [["", false]]
			},
			"7052": {
				"name": "Gemeinde Surses - Cumegn Surses",
				"rows": [["", false]]
			},
			"123": {
				"name": "Harderbahn AG",
				"rows": [["", false]]
			},
			"9045": {
				"name": "Intertours ME Sàrl (Aventibus)",
				"rows": [["Aventibus", true]]
			},
			"348": {
				"name": "Impianti turistici Rivera - Monte Tamaro",
				"rows": [["", false]]
			},
			"804": {
				"name": "JAC",
				"rows": [["Ligne 274, uniquement sur le territoire suisse", true]]
			},
			"124": {
				"name": "Jungfraubahn AG",
				"rows": [["", false]]
			},
			"306": {
				"name": "Lauchernalp Bergbahnen AG",
				"rows": [["", false]]
			},
			"204": {
				"name": "Sihltal Zürich Uetliberg Bahn SZU AG",
				"rows": [["", true]]
			},
			"298": {
				"name": "Genossenschaft Lenk Bergbahnen",
				"rows": [["", false]]
			},
			"274": {
				"name": "Belalp Bahnen AG",
				"rows": [["", true]]
			},
			"250": {
				"name": "Luftseilbahn Dallenwil-Niederrickenbach",
				"rows": [["", true]]
			},
			"254": {
				"name": "Luftseilbahn Dallenwil-Wirzweli AG (LDW)",
				"rows": [["", true]]
			},
			"55": {
				"name": "Compagnie du chemin de fer Lausanne-Echallens-Bercher SA",
				"rows": [["", true]]
			},
			"614": {
				"name": "Elsigenalpbahnen AG",
				"rows": [["", false]]
			},
			"264": {
				"name": "Stockhornbahn AG",
				"rows": [["", false]]
			},
			"263": {
				"name": "Luftseilbahn Fürgangen-Bellwald",
				"rows": [["", true]]
			},
			"244": {
				"name": "Luftseilbahn Gampel-Jeizinen",
				"rows": [["", false]]
			},
			"272": {
				"name": "Luftseilbahn Grindelwald-Pfingstegg AG",
				"rows": [["", false]]
			},
			"252": {
				"name": "Lenzerheide Bergbahnen AG",
				"rows": [["", false]]
			},
			"255": {
				"name": "Luftseilbahn Jakobsbad-Kronberg AG",
				"rows": [["", false]]
			},
			"310": {
				"name": "Luftseilbahn Kalpetran-Embd",
				"rows": [["", true]]
			},
			"313": {
				"name": "Luftseilbahn Kräbel-Rigi Scheidegg AG",
				"rows": [["", true]]
			},
			"228": {
				"name": "Luftseilbahn Kandersteg-Sunnbüel (Gemmi) AG",
				"rows": [["", false]]
			},
			"281": {
				"name": "Luftseilbahn Küssnacht-Seebodenalp AG",
				"rows": [["", false]]
			},
			"297": {
				"name": "Torrent-Bahnen Leukerbad-Albinen AG",
				"rows": [["", false]]
			},
			"855": {
				"name": "Verkehrsbetriebe Leuk-Leukerbad und Umgebung",
				"rows": [["", true], ["Leukerbad", true]]
			},
			"229": {
				"name": "Luftseilbahn Leukerbad-Gemmipass AG",
				"rows": [["", false]]
			},
			"273": {
				"name": "Sportbahnen Marbachegg AG",
				"rows": [["", false]]
			},
			"189": {
				"name": "Société de Navigation sur les Lacs de Neuchâtel et Morat S.A.",
				"rows": [["", true]]
			},
			"226": {
				"name": "Luftseilbahn Obergschwend – Rigi-Burggeist AG",
				"rows": [["", false]]
			},
			"3257": {
				"name": "La Punt Ferien",
				"rows": [["", false]]
			},
			"332": {
				"name": "Luftseilbahn Raron-Eischoll",
				"rows": [["", true]]
			},
			"232": {
				"name": "LRF Luftseilbahn Rhäzüns-Feldis AG",
				"rows": [["", true]]
			},
			"276": {
				"name": "Rosswald Bahnen AG",
				"rows": [["", false]]
			},
			"211": {
				"name": "Luftseilbahn Raron-Unterbäch",
				"rows": [["", true]]
			},
			"280": {
				"name": "Luftseilbahn Stalden-Staldenried-Gspon",
				"rows": [["", true]]
			},
			"291": {
				"name": "Luftseilbahn Stalden-Staldenried-Gspon",
				"rows": [["Staldenried – Gspon", false]]
			},
			"270": {
				"name": "Luftseilbahn-Genossenschaft Schattdorf-Haldi",
				"rows": [["", true]]
			},
			"268": {
				"name": "Schilthornbahn AG (Mürren-Schilthorn)",
				"rows": [["", false]]
			},
			"256": {
				"name": "Schilthornbahn AG (Stechelberg-Mürren)",
				"rows": [["", true]]
			},
			"141": {
				"name": "Schilthornbahn AG (Allmendhubel)",
				"rows": [["", false]]
			},
			"213": {
				"name": "Säntis Schwebebahn AG",
				"rows": [["", false]]
			},
			"349": {
				"name": "Lungern-Turren-Bahn AG",
				"rows": [["Lungern – Turren", false]]
			},
			"290": {
				"name": "Luftseilbahn Turtmann-Unterems-Oberems",
				"rows": [["", true]]
			},
			"214": {
				"name": "Luftseilbahn Unterterzen-Flumserberg AG",
				"rows": [["", true]]
			},
			"215": {
				"name": "Luftseilbahn Wasserauen-Ebenalp AG",
				"rows": [["", false]]
			},
			"216": {
				"name": "Luftseilbahn Wengen-Männlichen AG",
				"rows": [["", false]]
			},
			"29": {
				"name": "Transports de la région Morges-Bière-Cossonay SA",
				"rows": [["", true]]
			},
			"764": {
				"name": "Transports de la région Morges-Bière-Cossonay SA (Auto)",
				"rows": [["", true]]
			},
			"344": {
				"name": "Transports de la région Morges-Bière-Cossonay SA",
				"rows": [["", true]]
			},
			"129": {
				"name": "Ferrovia Monte Generoso SA",
				"rows": [["", false]]
			},
			"93": {
				"name": "Matterhorn Gotthard Bahn (Brig-Zermatt)",
				"rows": [["", true]]
			},
			"48": {
				"name": "Matterhorn Gotthard Bahn (Furka Oberalp)",
				"rows": [["", true]]
			},
			"199": {
				"name": "Mouettes genevois SA (MGsa)",
				"rows": [["Genève (toutes les lignes jusqu’à la frontière suisse)", true]]
			},
			"64": {
				"name": "Compagnie du Chemin de fer Montreux-Oberland Bernois",
				"rows": [["", true]]
			},
			"795": {
				"name": "Compagnie du Chemin de fer Montreux-Oberland Bernois (Auto)",
				"rows": [["", false]]
			},
			"134": {
				"name": "Funicolare Lugano-Paradiso - Monte San Salvatore SA",
				"rows": [["", false]]
			},
			"709": {
				"name": "Mühleggbahn AG",
				"rows": [["", true]]
			},
			"42": {
				"name": "Transports Montreux-Vevey-Riviera SA",
				"rows": [["", true]]
			},
			"125": {
				"name": "Transports Montreux-Vevey-Riviera SA",
				"rows": [["", true]]
			},
			"131": {
				"name": "Transports Montreux-Vevey-Riviera SA",
				"rows": [["", true], ["Haut-de-Caux – Rochers-de-Naye", true]]
			},
			"155": {
				"name": "Transports Montreux-Vevey-Riviera SA",
				"rows": [["", true]]
			},
			"135": {
				"name": "Niesenbahn AG",
				"rows": [["", false]]
			},
			"149": {
				"name": "Niederhornbahn AG",
				"rows": [["", true]]
			},
			"239": {
				"name": "Niederhornbahn AG",
				"rows": [["Beatenberg – Niederhorn", false]]
			},
			"66": {
				"name": "Compagnie du chemin de fer Nyon-St.Cergue-Morez SA",
				"rows": [["", true]]
			},
			"716": {
				"name": "Ortsbus St. Moritz",
				"rows": [["", true]]
			},
			"801": {
				"name": "PostAuto AG",
				"rows": [["", true]]
			},
			"802": {
				"name": "PostAuto AG Berg",
				"rows": [["", true], ["Fidaz, Bargis - Fidaz, Waldrand / Laax GR, Posta - Laax GR, Nagens / Poschiavo - Selva (Li Curt, Selva) / Brusio - Cavaione / Sfazu - Alp Camp / Nods, école - Chasseral /", false]]
			},
			"765": {
				"name": "PostAuto AG (Bus Commune Sion)",
				"rows": [["", true]]
			},
			"342": {
				"name": "Pradaschier AG Top",
				"rows": [["", false]]
			},
			"136": {
				"name": "Pilatus-Bahnen AG",
				"rows": [["", false]]
			},
			"288": {
				"name": "Bergbahnen Flumserberg AG",
				"rows": [["", false]]
			},
			"165": {
				"name": "UBS-Polybahn AG",
				"rows": [["", true]]
			},
			"287": {
				"name": "Pizolbahnen AG",
				"rows": [["", false]]
			},
			"223": {
				"name": "Pendicularas Scuol SA",
				"rows": [["", false]]
			},
			"74": {
				"name": "RegionAlps SA",
				"rows": [["", true]]
			},
			"137": {
				"name": "Rigi Bahnen AG",
				"rows": [["", true]]
			},
			"873": {
				"name": "Regionalbus Lenzburg AG",
				"rows": [["", true]]
			},
			"88": {
				"name": "Regionalverkehr Bern-Solothurn AG",
				"rows": [["", true]]
			},
			"850": {
				"name": "Regionalverkehr Bern-Solothurn AG Auto",
				"rows": [["", true]]
			},
			"896": {
				"name": "Regiobus AG",
				"rows": [["", true]]
			},
			"72": {
				"name": "Rhätische Bahn AG (RhB)",
				"rows": [["", true]]
			},
			"865": {
				"name": "Rhätische Bahn AG (RhB) Auto",
				"rows": [["", true]]
			},
			"294": {
				"name": "Télé Anzère",
				"rows": [["", false]]
			},
			"886": {
				"name": "Regionale Verkehrsbetriebe Baden-Wettingen (RVBW) AG",
				"rows": [["", true]]
			},
			"11": {
				"name": "Schweizerische Bundesbahnen AG",
				"rows": [["", true]]
			},
			"351": {
				"name": "SBB GmbH",
				"rows": [["Basel SBB – Basel Bad. Bahnhof – Riehen", true], ["Schaffhausen – Erzingen", true]]
			},
			"797": {
				"name": "Stadtbus Frauenfeld",
				"rows": [["", true]]
			},
			"354": {
				"name": "Südbadenbus GmbH",
				"rows": [
					["Singen – Stein am Rhein", true],
					["Linienabschnitte in der Schweiz", true],
					["Rheinfelden (D) Kreiskrankenhaus – HPS/Regionalspital", true]
				]
			},
			"195": {
				"name": "Schweizerische Bodensee-Schifffahrtsgesellschaft AG",
				"rows": [["Fähre Romanshorn – Friedrichshafen", true], ["Längsfahrten am CH-Ufer / Rheineck - Konstanz", true]]
			},
			"357": {
				"name": "Schweizerische Bodensee-Schifffahrtsgesellschaft AG",
				"rows": [["Rorschach – Lindau direkt oder via Wasserburg / Konstanz – Insel Mainau – Meersburg / Rundfahrten zwischen CH-Ufern und Hagnau, Langenargen", false]]
			},
			"369": {
				"name": "Stadtbus Tuttlingen Klink GmbH",
				"rows": [["Stein am Rhein - Stein am Rhein, Grenzstein", true]]
			},
			"882": {
				"name": "Stadtbus Winterthur",
				"rows": [["", true]]
			},
			"180": {
				"name": "Schifffahrts-Genossenschaft Greifensee",
				"rows": [["", false], ["Uster - Maur", true]]
			},
			"181": {
				"name": "Schifffahrtsgesellschaft Hallwilersee AG",
				"rows": [["", true]]
			},
			"185": {
				"name": "Schifffahrtsgesellschaft des Vierwaldstättersees (SGV) AG",
				"rows": [["", true]]
			},
			"186": {
				"name": "Schifffahrtsgesellschaft für den Zugersee AG (SGZ)",
				"rows": [["", true]]
			},
			"142": {
				"name": "Compagnie de Chemin de Fer et d'Autobus Sierre-Montana-Crans (SMC) SA",
				"rows": [["", true]]
			},
			"222": {
				"name": "Sportbahnen Melchsee-Frutt Korporation Kerns",
				"rows": [["", false]]
			},
			"143": {
				"name": "Funiculaire St-Imier - Mont-Soleil SA",
				"rows": [["", true]]
			},
			"426": {
				"name": "SNCF LEX",
				"rows": [["Chêne-Bourg, frontière - Annemasse", true], ["Le Châtelard-Frontière - Vallorcine", false]]
			},
			"188": {
				"name": "Società Navigazione del Lago di Lugano SA",
				"rows": [["", true]]
			},
			"737": {
				"name": "Società Navigazione del Lago di Lugano SA - Auto",
				"rows": [["", true]]
			},
			"190": {
				"name": "Società Navigazione del Lago di Lugano SA - Lago Maggiore",
				"rows": [["Lago Maggiore innerhalb Schweizer Becken", true]]
			},
			"36": {
				"name": "Schweizerische Südostbahn AG",
				"rows": [["", true]]
			},
			"82": {
				"name": "Schweizerische Südostbahn AG",
				"rows": [["", true]]
			},
			"347": {
				"name": "Seilbahngenossenschaft Illgau",
				"rows": [["", true]]
			},
			"235": {
				"name": "Seilbahn Rickenbach-Rotenfluh",
				"rows": [["", true]]
			},
			"424": {
				"name": "Società Subalpina di Imprese Ferroviare S.p.A.",
				"rows": [["", true]]
			},
			"615": {
				"name": "Südtiroler Transportstrukturen AG",
				"rows": [["Malles - Merano", false]]
			},
			"704": {
				"name": "Südtiroler Transportstrukturen AG",
				"rows": [["Martina, cunfin – Malles, stazione", true]]
			},
			"234": {
				"name": "Saastal Bergbahnen AG",
				"rows": [["", false]]
			},
			"145": {
				"name": "Stanserhorn-Bahn-Aktiengesellschaft",
				"rows": [["", true]]
			},
			"146": {
				"name": "STI Bus AG",
				"rows": [["", true]]
			},
			"605": {
				"name": "STI Bus AG",
				"rows": [["Grindelwald - Bussalp/Schwarzwaldalp", false]]
			},
			"859": {
				"name": "STI Bus AG",
				"rows": [["", true]]
			},
			"319": {
				"name": "Stoosbahnen AG - Morschach-Stoos",
				"rows": [["", true]]
			},
			"112": {
				"name": "Stoosbahnen AG - Schlattli - Stoos",
				"rows": [["", true]]
			},
			"7047": {
				"name": "Verein Bus alpin",
				"rows": [["", false]]
			},
			"827": {
				"name": "Städtische Verkehrsbetriebe Bern (SVB)",
				"rows": [["", true]]
			},
			"721": {
				"name": "Städtische Verkehrsbetriebe Bern (SVB)",
				"rows": [["", true]]
			},
			"202": {
				"name": "Seilbahn Weissenstein AG",
				"rows": [["", false]]
			},
			"78": {
				"name": "Sihltal Zürich Uetliberg Bahn SZU AG",
				"rows": [["", true]]
			},
			"807": {
				"name": "Sihltal Zürich Uetliberg Bahn SZU AG - Auto",
				"rows": [["", true]]
			},
			"613": {
				"name": "Tschentenbahnen AG",
				"rows": [["", false]]
			},
			"689": {
				"name": "Tiefbauamt Graubünden",
				"rows": [["Arvigo - Braggio / Selma - Landarenca", true]]
			},
			"113": {
				"name": "Toggenburg Bergbahnen AG",
				"rows": [["Alt St. Johann – Alp Selamatt", false], ["", false]]
			},
			"277": {
				"name": "Téléphérique Dorénaz-Champexd'Alesse",
				"rows": [["", true]]
			},
			"151": {
				"name": "Transport public de la Région Lausannoise SA",
				"rows": [["", true]]
			},
			"233": {
				"name": "Télé-Leysin-Col des Mosses - La Lécherette",
				"rows": [["", false]]
			},
			"835": {
				"name": "TMR Transports de Martigny et Régions SA - Auto",
				"rows": [["", true]]
			},
			"61": {
				"name": "TMR Transports de Martigny et Régions SA",
				"rows": [["Martigny – Le Châtelard-Frontière", true]]
			},
			"23": {
				"name": "Transports Publics du Chablais SA",
				"rows": [["", true], ["Villars-sur-Ollon – Colde-Bretaye", true]]
			},
			"818": {
				"name": "Transports Publics du Chablais SA Auto",
				"rows": [["", true], ["Aigle – Villeneuve", true]]
			},
			"53": {
				"name": "Transports publics fribourgeois (TPF Trafic) SA",
				"rows": [["", true]]
			},
			"834": {
				"name": "Transports publics fribourgeois (TPF Trafic) SA Auto",
				"rows": [["", true]]
			},
			"828": {
				"name": "Transports publics fribourgeois (TPF Trafic) SA",
				"rows": [["", true]]
			},
			"791": {
				"name": "Transports publics fribourgeois (TPF Trafic) SA",
				"rows": [["", true]]
			},
			"881": {
				"name": "Transports publics genevois",
				"rows": [["Genève (toutes les lignes jusqu’à la frontière suisse)", true], ["Regional (toutes les lignes jusqu’à la frontière suisse)", true]]
			},
			"955": {
				"name": "Trasporti Pubblici Luganesi",
				"rows": [["", true]]
			},
			"738": {
				"name": "Transports Publics de la Région Nyonnaise S.A.",
				"rows": [["", true]]
			},
			"97": {
				"name": "Transports Vallée de Joux-Yverdon-Ste-Croix S.A:",
				"rows": [["", true]]
			},
			"895": {
				"name": "Transports Vallée de Joux-Yverdon-Ste-Croix S.A:",
				"rows": [["", true]]
			},
			"227": {
				"name": "Téléphérique Riddes-Isérables",
				"rows": [["", true]]
			},
			"156": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true], ["Nordic`Bus Les Hauts-Geneveys - Vue des Alpes", true]]
			},
			"796": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true]]
			},
			"792": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true]]
			},
			"44": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true]]
			},
			"73": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true]]
			},
			"153": {
				"name": "Transports Publics Neuchâtelois SA",
				"rows": [["", true]]
			},
			"154": {
				"name": "Treib-Seelisberg-Bahn AG",
				"rows": [["", true]]
			},
			"853": {
				"name": "Theytaz Excursions SA",
				"rows": [["", true]]
			},
			"220": {
				"name": "Touristische Unternehmung Grächen AG",
				"rows": [["", false]]
			},
			"311": {
				"name": "Téléverbier SA",
				"rows": [["Le Châble - Verbier", true]]
			},
			"618": {
				"name": "Télé Villars-Gryon-Diablerets SA",
				"rows": [["Villars - Roc d'Orsay / La Barboleuse - Les Chaux / Diablerets Express", false]]
			},
			"193": {
				"name": "Schweizerische Schifffahrtsgesellschaft Untersee und Rhein AG",
				"rows": [["", true]]
			},
			"889": {
				"name": "Verkehrsbetriebe Biel",
				"rows": [["", true]]
			},
			"101": {
				"name": "Verkehrsbetriebe Biel / Evilard",
				"rows": [["", true]]
			},
			"103": {
				"name": "Verkehrsbetriebe Biel / Magglingen",
				"rows": [["", true]]
			},
			"740": {
				"name": "Verkehrsbetrieb der Landschaft Davos",
				"rows": [["", true]]
			},
			"773": {
				"name": "Verkehrsbetriebe Glattal AG",
				"rows": [["", true]]
			},
			"799": {
				"name": "Verkehrsbetriebe Herisau",
				"rows": [["", true]]
			},
			"820": {
				"name": "Verkehrsbetriebe Luzern AG",
				"rows": [["", true]]
			},
			"316": {
				"name": "Valbianca SA Airolo",
				"rows": [["", false]]
			},
			"885": {
				"name": "Verkehrsbetriebe der Stadt St.Gallen",
				"rows": [["", true]]
			},
			"836": {
				"name": "Verkehrsbetriebe Schaffhausen",
				"rows": [["", true]]
			},
			"846": {
				"name": "Verkehrsbetriebe Schaffhausen Regionalverkehr",
				"rows": [["", true]]
			},
			"849": {
				"name": "Verkehrsbetriebe Zürich",
				"rows": [["", true]]
			},
			"803": {
				"name": "VerAlp",
				"rows": [["Le Châtelard - Les Montuires - Lac d'Emosson", false]]
			},
			"805": {
				"name": "Verkehrsbetrieb LIECHTENSTEIN-mobil",
				"rows": [["", true]]
			},
			"876": {
				"name": "VMCV SA",
				"rows": [["", true]]
			},
			"7081": {
				"name": "Verein Naturpark Beverin",
				"rows": [["", false]]
			},
			"727": {
				"name": "Verkehrsbetriebe der Stadt Kreuzlingen",
				"rows": [["", true]]
			},
			"748": {
				"name": "Verkehrsverbund Tirol GesmbH",
				"rows": [["Martina, cunfin – Landeck", true]]
			},
			"478": {
				"name": "Verkehrsverbund Vorarlberg GmbH",
				"rows": [["Buchs SG - Schaanwald", true]]
			},
			"838": {
				"name": "Verkehrsbetriebe Zürichsee und Oberland (VZO) AG",
				"rows": [["", true]]
			},
			"157": {
				"name": "Wengernalpbahn AG",
				"rows": [["", false]]
			},
			"150": {
				"name": "Wengernalpbahn AG / Lauterbrunnen-Wengen",
				"rows": [["", true]]
			},
			"200": {
				"name": "Wengernalpbahn AG / Eiger-Express",
				"rows": [["", false]]
			},
			"710": {
				"name": "Bürgerbus Walperswil - Epsach - Täuffelen - Aarberg",
				"rows": [["", true]]
			},
			"299": {
				"name": "Zermatt Bergbahnen AG",
				"rows": [["", false]]
			},
			"158": {
				"name": "Zugerbergbahn AG",
				"rows": [["", true]]
			},
			"132": {
				"name": "zb Zentralbahn AG",
				"rows": [["", true]]
			},
			"86": {
				"name": "zb Zentralbahn AG",
				"rows": [["", true]]
			},
			"194": {
				"name": "Zürichsee-Schifffahrtsgesellschaft AG",
				"rows": [["", true]]
			},
			"839": {
				"name": "Zugerland Verkehrsbetriebe AG",
				"rows": [["", true]]
			}
		};
	})))();
}

// src/operator-names.json
var operator_names_default;
function init_operator_names() {
	return (init_operator_names = __esmMin((() => {
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		;
		operator_names_default = {
			"101": "Verkehrsbetriebe Biel",
			"103": "Verkehrsbetriebe Biel",
			"104": "Brienz Rothorn Bahn AG",
			"105": "Braunwald-Standseilbahn",
			"107": "Bürgenstock Bahn AG",
			"109": "Davos Klosters Bergbahnen (dpb)",
			"11": "Schweizerische Bundesbahnen SBB",
			"111": "Sportbahnen Davos",
			"112": "Standseilbahn Schwyz-Stoos AG",
			"113": "Toggenburg Bergbahnen Unterwasser",
			"114": "Engelberg-Trübsee-Titlis",
			"116": "Società Funicolare Cassarate-Monte Brè",
			"117": "Funicolare Ritom SA",
			"118": "Aufzug Matte-Plattform (Bern)",
			"119": "Drahtseilbahn Marzili-Stadt Bern AG",
			"120": "Parkhotel Giessbach AG",
			"121": "Gornergratbahn",
			"122": "Gurtenbahn",
			"123": "Harderbahn",
			"124": "Jungfraubahn",
			"125": "Montreux-Vevey-Riviera (las)",
			"128": "Aare Seeland mobil (ltb)",
			"129": "Ferrovia Monte Generoso",
			"131": "Montreux-Vevey-Riviera (mtgn)",
			"133": "Celeriner Bergbahnen - Punt Muragl-Muottas Muragl",
			"134": "Lugano-Monte San Salvatore",
			"135": "Niesenbahn",
			"136": "Pilatusbahnen",
			"13600": "Kriens-Fräkmüntegg",
			"137": "Rigi Bahnen AG",
			"13700": "Weggis-Rigi Kaltbad",
			"138": "Bus Ostschweiz",
			"140": "Berner Oberland-Bahnen",
			"141": "Schilthornbahn (sbm)",
			"142": "Sierre-Montana-Crans",
			"143": "Funiculaire Saint-Imier-Mont-Soleil SA",
			"145": "Stanserhornbahn",
			"146": "STI Bus AG",
			"147": "Bergbahnen Engadin St. Moritz AG",
			"149": "Niederhornbahn AG",
			"150": "Wengernalpbahn Lauterbrunnen-Wengen",
			"151": "Transports Publics de la Région Lausannoise sa",
			"153": "Transports Publics Neuchâtelois SA (tn)",
			"15300": "Transports Publics Neuchâtelois SA",
			"154": "Treib-Seelisberg-Bahn",
			"155": "Montreux-Vevey-Riviera (vcp)",
			"156": "Service d'automobiles TRN (vr)",
			"157": "Wengernalpbahn",
			"158": "Zugerbergbahn",
			"159": "Interlaken-Heimwehfluh",
			"160": "Dampfbahn Furka-Bergstrecke",
			"163": "Società della Funicolare Locarno-Madonna del Sasso SA",
			"164": "Dolderbahn Betriebs AG",
			"165": "Poly-Bahn Zürich",
			"166": "Funiculaire Neuchâtel-Université - Neuchâtel-Gare",
			"167": "Alplift AG",
			"179": "Ägerisee Schifffahrt AG",
			"180": "Schifffahrts-Genossenschaft Greifensee",
			"181": "Hallwilersee",
			"182": "Bielersee-Schifffahrts-Gesellschaft AG",
			"183": "BLS Schifffahrt AG (brs)",
			"184": "CGN SA",
			"185": "Vierwaldstättersee",
			"186": "Schifffahrtsgesellschaft für den Zugersee AG",
			"188": "Lago di Lugano",
			"189": "Lacs de Neuchâtel et Morat",
			"190": "Società Navigazione del Lago di Lugano SA",
			"192": "BLS Schifffahrt AG (ths)",
			"193": "Schweiz. Schifffahrtsgesellschaft Untersee und Rhein AG",
			"194": "Zürichsee-Schifffahrtsgesellschaft AG (ZSG)",
			"195": "Schweizerische Bodensee-Schifffahrt AG",
			"196": "Zürichsee-Fähre Horgen-Meilen AG",
			"197": "Schiffsbetrieb Walensee",
			"199": "Mouettes genevoises SA",
			"200": "Wengernalpbahn Grindelwald Grund - Eigergletscher",
			"201": "Grindelwald-First",
			"202": "Seilbahn Weissenstein AG",
			"203": "Brunni-Bahnen Engelberg AG",
			"204": "Adliswil-Felsenegg",
			"205": "Bergbahnen Beckenried-Emmetten",
			"207": "Davos Klosters Bergbahnen (bbbj)",
			"208": "Davos Klosters Bergbahnen (lkp)",
			"210": "Funivia Monte Lema SA",
			"211": "Raron-Unterbäch",
			"212": "Chalais-Briey-Vercorin",
			"214": "Luftseilbahn Unterterzen-Flumserberg AG",
			"215": "Wasserauen-Ebenalp",
			"216": "Wengen-Männlichen",
			"217": "Portes du Soleil Suisse SA",
			"218": "Bergbahnen Engadin St. Moritz, Bernina-Diavolezza (lbd)",
			"219": "Arosa Bergbahnen",
			"22": "Appenzeller Bahnen (ab)",
			"220": "Touristische Unternehmung Grächen AG",
			"222": "Sportbahnen Melchsee-Frutt (lsm)",
			"223": "Pendicularas Scuol SA",
			"224": "Sportbahnen Pischa",
			"225": "Bergbahnen Destination Gstaad AG",
			"226": "Luftseilbahn Obergschwend-Rigi-Burggeist AG",
			"227": "Téléphérique Riddes-Isérables",
			"228": "Luftseilbahn Kandersteg-Sunnbüel (Gemmi) AG",
			"229": "Leukerbad-Gemmipass",
			"23": "Transports Publics du Chablais",
			"230": "Savognin-Bergbahnen AG",
			"232": "Rhäzüns-Feldis/Veulden",
			"233": "Télé-Leysin-Col des Mosses - La Lécherette SA",
			"234": "Saastal Bergbahnen AG",
			"235": "Rotenfluebahn Mythenregion AG",
			"236": "Chur-Dreibündenstein",
			"237": "Reigoldswil-Wasserfallen",
			"238": "Engadin St. Moritz Mountains AG",
			"239": "Niederhornbahn AG",
			"240": "Sattel-Hochstuckli AG",
			"244": "Gampel-Jeizinen",
			"245": "Remontées Mécaniques Crans-Montana-Aminona",
			"247": "Curtinatsch-Piz Lagalb",
			"249": "Surlej-Silvaplana-Corvatsch",
			"250": "Dallenwil-Niederrickenbach",
			"251": "Andermatt-Sedrun Sport AG",
			"252": "Lenzerheide Bergbahnen",
			"253": "Hoher Kasten Drehrestaurant und Seilbahn AG",
			"254": "Dallenwil-Wirzweli",
			"255": "Jakobsbad-Kronberg",
			"256": "Stechelberg-Mürren-Schilthorn (lsms)",
			"257": "Bergbahnen Wildhaus AG",
			"258": "Funiculaire St-Luc-Chandolin",
			"261": "Gstaad 3000 AG",
			"262": "Aletsch Bahnen AG",
			"263": "Fürgangen-Bellwald",
			"264": "Stockhornbahn AG",
			"265": "Bergbahnen Flumserberg AG",
			"267": "Pontresina-Alp Languard",
			"268": "Luftseilbahn Mürren-Schilthorn",
			"270": "Luftseilbahn Schattdorf-Haldi",
			"272": "Grindelwald-Pfingstegg",
			"273": "Marbach-Marbachegg",
			"274": "Blatten-Belalp",
			"276": "Rosswald Bahnen AG",
			"277": "Téléphérique Dorénaz-Champex d'Alesse/Commune de Dorénaz",
			"279": "Verdasio-Rasa",
			"280": "Stalden-Gspon",
			"281": "Küssnacht am Rigi-Seebodenalp",
			"282": "Bergbahnen Engstligenalp AG",
			"283": "Bergbahnen Sörenberg AG",
			"286": "Cardada Impianti Turistici",
			"287": "Pizolbahnen AG",
			"288": "Bergbahnen Flumserberg AG",
			"29": "Transports de la région Morges-Bière-Cossonay",
			"290": "Turtmann-Unterems-Oberems",
			"291": "Staldenried-Gspon",
			"293": "Glaris-Rinerhorn",
			"294": "Remontées Méc. du Wildhorn Anzère",
			"296": "Brusino-Arsizio-Serpiano",
			"297": "Torrent-Bahnen Leukerbad-Albinen AG",
			"298": "Lenk Bergbahnen",
			"299": "Zermatt Bergbahnen AG",
			"3002": "Aletsch-Express Riederalp-Bettmeralp",
			"3003": "Télésiège Buttes-La Robella",
			"3004": "Transports publics fribourgeois",
			"3005": "Kaisereggbahnen Schwarzsee AG",
			"3009": "Centre Touristique Moléson",
			"301": "Schutt Atzmännig",
			"3012": "Luftseilbahngenossenschaft Gitschenen",
			"3013": "Télé-Villars-Gryon",
			"3024": "TéléLaFouly-ChampexLac SA",
			"3028": "Remontées mécaniques SA",
			"303": "Bergbahnen Hoch-Ybrig AG",
			"3031": "Télé-Thyon SA",
			"3032": "Theytaz Excursions Sion",
			"3033": "Télésiège Lana-La Meina",
			"3036": "Luftseilbahngenossenschaft Brügg-Eierschwand-Ruogig",
			"3040": "Téléovronnaz SA",
			"3042": "Sesselbahn Fatschel - Triemel",
			"3046": "Sesselbahn Riedli - Nüegg (Wiriehorn)",
			"3050": "Sportbahnen Unterbäch AG",
			"3051": "Sesselbahn St. Moritz Suvretta-Randolins",
			"3052": "Sesselbahn Visperterminen-Giw",
			"3054": "Seilbahngenossenschaft Embd-Schalb",
			"306": "Lauchernalp Bergbahnen AG",
			"3063": "Bellwald Sportbahnen AG",
			"307": "Bergbahnen Meiringen-Hasliberg",
			"3070": "Sesselbahn Kiental-Ramslauenen",
			"3073": "Bergbahnen Adelboden AG",
			"3083": "Aufzug Hammetschwand",
			"3085": "Genossenschaft Luftseilbahn Sulwald",
			"3087": "Reichenbachfall-Bahn",
			"309": "Klosters-Madrisa Bergbahn",
			"3090": "Kriens-Sonnenberg-Bahn",
			"3091": "Sportbahnen Melchsee-Frutt (ldb)",
			"3092": "Luftseilbahn Engelberg-Fürenalp",
			"3093": "Luftseilbahn Fell-Chrüzhütte",
			"3094": "Luftseilbahn Fellboden-Bannalpsee",
			"3099": "Luftseilbahn Niederbauen",
			"31": "Aargau Verkehr AG",
			"310": "Luftseilbahn Kalpetran-Embd",
			"3101": "Genossenschaft Tschinglenbahn Elm",
			"3102": "Stoosbahnen AG",
			"3105": "Holzegg Liegenschaften AG",
			"3106": "Bergbahnen Hoch-Ybrig AG",
			"3107": "Bergbahnen Hoch-Ybrig AG",
			"3108": "Luftseilbahn Attinghausen-Brüsti AG",
			"3109": "Luftseilbahn Flüelen-Eggbergen",
			"311": "Téléverbier",
			"3110": "Biel-Kinzig AG",
			"3112": "Seilbahngenossenschaft Golzern",
			"3115": "Luftseilbahngenossenschaft Arnisee",
			"3119": "Cantone di Grigioni",
			"312": "Gondelbahn Grindelwald-Männlichen AG",
			"3120": "Funivia Selma-Landarenca",
			"3121": "Kraftwerk Sanetsch AG",
			"3123": "Funiva San Carlo-Robiei",
			"3128": "Sesselbahn Krümmenschwil-Rietbach",
			"313": "Luftseilbahn Kräbel-Rigi Scheidegg AG",
			"3130": "Sportbahnen Amden",
			"3131": "Berggasthaus Staubern AG",
			"3133": "Bergbahnen Malbun AG",
			"3135": "Sportbahnen Kerenzerberg GmbH",
			"3136": "Genossenschaft Luftseilbahn Morgenholz",
			"3137": "Luftseilbahn Kies-Mettmen",
			"3138": "Luftseilbahn Matt-Weissenberg",
			"3139": "Sportbahnen Elm",
			"314": "Télécabine Vercorin-Crêt-du-Midi",
			"3140": "Aelplibahn Malans Genossenschaft",
			"3142": "Gemeinde Grüsch",
			"3146": "Bergbahnen Obersaxen AG",
			"3148": "Bergbahnen Piz Mundaun AG",
			"315": "Bergbahnen Hohsaas AG",
			"3151": "Sesselbahn Vals-Gadenstatt",
			"3152": "Bergbahnen Piz Mundaun AG",
			"3158": "Sesselbahn Feldis-Mutta",
			"316": "Valbianca SA Airolo",
			"3160": "EWZ Bergeller Kraftwerke",
			"3161": "Bergbahnen Samnaun AG",
			"3162": "ebs Energie AG",
			"3165": "Luftseilbahn Illgau - Vorder Oberberg",
			"3168": "Sportbahnen Braunwald AG",
			"3181": "Navigation Lac de Joux",
			"3182": "Solarfährbetrieb Thomas Geiger Reichenau",
			"3183": "Schiffahrtsunternehmung Silsersee",
			"3186": "Schiff Eglisau-Tössegg",
			"3188": "Luftseilbahn Amsteg-Arni",
			"319": "Stoosbahnen AG",
			"3190": "Fähre Beckenried-Gersau",
			"3191": "Wasserngrat 2000 AG",
			"3199": "MS Seestern + Gastro AG",
			"32": "Lauterbrunnen-Mürren",
			"3205": "Verein Bus alpin",
			"323": "Gondelbahn Kandersteg-Oeschinensee",
			"3257": "La Punt Ferien",
			"3258": "TéléCharmey SA",
			"3271": "Association neuchâteloise des Amis du Tramway ANAT",
			"329": "Bergbahnen Disentis",
			"33": "BLS AG (bls)",
			"332": "Raron-Eischoll",
			"336": "Bergün Filisur Tourismus AG",
			"337": "Remontées Mécaniques Grimentz-Zinal SA",
			"344": "Transports de la Région Morges-Bière-Cossonay",
			"346": "Luftseilbahn Kandersteg-Allmenalp",
			"347": "Seilbahn Ried Illgau",
			"348": "Impianti turistici Rivera-Monte Tamaro",
			"349": "LTB Lungern-Turren-Bahn AG",
			"35": "Berner Oberland-Bahnen",
			"351": "SBB GmbH (Grenzverkehr)",
			"360": "Bodensee-Schiffsbetriebe GmbH",
			"37": "Baselland Transport",
			"371": "Société coopérative du Chemin de fer - Musée Blonay-Chamby",
			"38": "Aare Seeland mobil (bti)",
			"3862": "KWO Seilbahnen",
			"3955": "Trasporti Pubblici Luganesi SA",
			"41": "Aargau Verkehr AG",
			"42": "Montreux-Vevey-Riviera (cev)",
			"43": "Chemins de fer du Jura",
			"44": "Transports Publics Neuchâtelois SA (cmn)",
			"46": "Forchbahn",
			"47": "Lugano-Ponte Tresa",
			"48": "Matterhorn Gotthard Bahn (fo)",
			"49": "Ferrovie Autolinee Regionali Ticinesi",
			"528": "Emmentalbahn GmbH",
			"53": "Transports publics fribourgeois",
			"55": "Lausanne-Echallens-Bercher",
			"56": "Aare Seeland mobil (rvo)",
			"602": "Bergbahnen Adelboden AG",
			"603": "Bergbahnen Adelboden AG",
			"605": "STI Bus AG",
			"609": "Comune di Personico",
			"61": "Transports de Martigny et Régions (mc)",
			"611": "Alpbus Fournier",
			"613": "Tschentenbahnen AG",
			"614": "Elsigenalpbahnen AG Frutigen, Luftseilbahn und Skilifte",
			"617": "Alpintrans GmbH",
			"619": "Luftseilbahn Meiringen-Reuti AG",
			"624": "Finanz Infra AG",
			"636": "Ernst Marti AG",
			"637": "Tourismus Val Surses Savognin Bivio AG",
			"64": "Montreux-Oberland Bernois",
			"65": "THURBO",
			"654": "Gander Autocar Sàrl",
			"66": "Compagnie du chemin de fer Nyon - St-Cergue - Morez",
			"682": "Gemeinde Wildhaus-Alt St. Johann",
			"697": "Bus Buchserberg",
			"7000": "Interimsfahrplan / Horaire interimaire / Orario ad interim",
			"7005": "Riffelalp Resort AG Zermatt",
			"7017": "Gemeinde St. Gallenkappel",
			"7025": "Busbetrieb Kandersteg - Gasterntal",
			"7027": "Walker's Söhne Urnerboden",
			"7031": "Aroser Verkehrsbetriebe",
			"7038": "Autobusbetrieb LEE",
			"7045": "Bürgerbus Gondiswil-Huttwil-Ufhusen",
			"7046": "Bürgerbus Kleindietwil-Oeschenbach-Walterswil",
			"7047": "Vischnaunca Sumvitg",
			"7049": "Förderverein Region Gantrisch",
			"7050": "ZB Bus Fahrplanbedürfnisse",
			"7052": "Gemeinde Surses - Cumegn Surses",
			"7055": "Funicar AG",
			"7058": "Engelberger Auto-Betriebe",
			"7061": "Ortsbus Saas-Fee",
			"7062": "Office du tourisme de Leysin",
			"7065": "Bus de la commune de Riddes",
			"7067": "Busbetrieb Oberems-Gruben",
			"7070": "Taxi, Bau- und Traxarbeiten Willi Schaad",
			"7078": "Busbetrieb Gemeinde Bergün",
			"708": "Elektrobus Zermatt",
			"7080": "Bus alpin Lombachalp",
			"7081": "Verein Naturpark Beverin",
			"7085": "Ortsbus der Gemeinde Silvaplana / Gemeinde Silvaplana",
			"7087": "Bürgerbus Rüderswil",
			"7088": "Trägerverein Historische Postautos",
			"709": "Mühleggbahn AG",
			"7094": "Gemeinde Luzein",
			"7095": "Ortsbus Andermatt",
			"710": "Bürgerbus Walperswil-Epsach-Täuffelen-Aarberg",
			"712": "Autoservizi Silvestri Livigno",
			"713": "Bus urbain de Martigny",
			"714": "Bus Sierrois",
			"716": "Ortsbus St. Moritz",
			"72": "Rhätische Bahn",
			"723": "Aargau Verkehr AG",
			"7230": "BLS Netz AG Ersatzverkehr",
			"7231": "SBB Infrastruktur AG Ersatzverkehr",
			"7240": "Ferrovie Autolinee Regionali Ticinesi Ersatzverkehr",
			"7244": "Aargau Verkehr AG Ersatzverkehr",
			"7250": "Rhätische Bahn Ersatzverkehr",
			"7251": "Sihltal-Zürich-Uetliberg-Bahn Ersatzverkehr",
			"7252": "Appenzeller Bahnen Ersatzverkehr",
			"7255": "Transports Publics Neuchâtelois SA Ersatzverkehr",
			"7256": "Transports de la région Morges-Bière-Cossonay Ersatzverkehr",
			"7257": "Transports de Martigny et Régions Ersatzverkehr",
			"7258": "Chemin de fer Nyon - St-Cergue - Morez Ersatzverkehr",
			"7259": "Chemins de fer du Jura Ersatzverkehr",
			"727": "Verkehrsbetriebe Kreuzlingen",
			"7274": "Lugano-Ponte Tresa Ersatzverkehr",
			"73": "Transports Publics Neuchâtelois SA (rvt)",
			"731": "Autotransports de la Vallée de Joux",
			"736": "Autolinea Mendrisiense SA",
			"737": "Servizio d'automobili",
			"738": "Transports Publics de la Région Nyonnaise",
			"74": "Regionalps",
			"740": "Verkehrsbetrieb der Landschaft Davos",
			"741": "Bus Nyon-Prangins",
			"744": "Automobildienst Appenzeller Bahnen",
			"755": "Autobusbetrieb Freienbach",
			"764": "Automobiles MBC",
			"765": "PostAuto AG (Bus Commune Sion)",
			"766": "Bus und Service AG (Chur)",
			"772": "Busbetrieb Rapperswil-Eschenbach-Rüti ZH",
			"773": "Verkehrsbetriebe Glattal",
			"777": "Bamert Bus",
			"78": "Sihltal-Zürich-Uetliberg-Bahn",
			"791": "Service d'automobiles TPF (tf)",
			"792": "Transports Publics Neuchâtelois SA (tc)",
			"793": "Busbetrieb Olten-Gösgen-Gäu",
			"796": "Service d'automobiles TRN (rvt Auto)",
			"797": "Stadtbus Frauenfeld",
			"799": "Verkehrsbetriebe Herisau",
			"801": "PostAuto AG",
			"804": "Jacquet Autocars",
			"805": "Verkehrsbetrieb LIECHTENSTEINmobil",
			"807": "Automobildienst SZU",
			"81": "Aare Seeland mobil (snb)",
			"810": "Busbetrieb Lichtensteig-Wattwil-Ebnat-Kappel",
			"811": "Autobus AG Liestal",
			"812": "Auto AG Rothenburg",
			"813": "AFA Bus AG",
			"814": "RegionAlps Bus",
			"815": "Bus und Service AG (Engadin)",
			"816": "Auto AG Uri",
			"817": "Autolinee FART",
			"818": "Transports Publics du Chablais (Bus)",
			"819": "Automobil Rottal AG",
			"82": "Schweizerische Südostbahn (sob)",
			"820": "Verkehrsbetriebe Luzern AG",
			"823": "Basler Verkehrsbetriebe",
			"827": "Städtische Verkehrsbetriebe Bern",
			"828": "Service d'automobiles TPF (Mobul)",
			"83": "VerticAlp SA",
			"832": "Autobetrieb Weesen-Amden",
			"833": "Automobiles CJ",
			"834": "Service d'automobiles TPF",
			"835": "Service d'automobiles TMR",
			"836": "Verkehrsbetriebe Schaffhausen",
			"838": "Verkehrsbetriebe Zürichsee und Oberland",
			"839": "Zugerland Verkehrsbetriebe",
			"840": "Busbetrieb Aarau",
			"841": "Auto AG Schwyz",
			"846": "Verkehrsbetriebe Schaffhausen",
			"849": "Verkehrsbetriebe Zürich",
			"850": "Autobusbetrieb RBS",
			"851": "Automobildienst Matterhorn Gotthard Bahn (fo auto)",
			"853": "Theytaz Excursions Sion",
			"855": "Auto Leuk-Leukerbad",
			"856": "Autobetrieb Sernftal",
			"858": "Autolinee Regionali Luganesi",
			"859": "STI Bus AG",
			"86": "Zentralbahn",
			"862": "Autolinee Bleniesi",
			"865": "Autoverkehr RhB",
			"870": "Automobildienste Aare Seeland mobil",
			"871": "Busland AG",
			"873": "Regionalbus Lenzburg",
			"876": "Transports publics Vevey-Montreux-Chillon-Villeneuve",
			"88": "Regionalverkehr Bern-Solothurn",
			"881": "Transports Publics Genevois",
			"882": "Stadtbus Winterthur",
			"883": "Busbetrieb Solothurn Grenchen und Umgebung",
			"885": "Verkehrsbetriebe der Stadt St.Gallen",
			"886": "Regionale Verkehrsbetriebe Baden-Wettingen",
			"889": "Verkehrsbetriebe Biel",
			"895": "Transports Vallée de Joux-Yverdon-Ste-Croix",
			"896": "Regiobus Gossau SG",
			"899": "Aargau Verkehr AG",
			"9028": "Gemeinde Celerina/Schlarigna",
			"9031": "Ortsbus Vals",
			"9045": "Intertours ME Sàrl",
			"908": "Dampfbahn-Verein Zürcher Oberland",
			"93": "Matterhorn Gotthard Bahn (bvz)",
			"955": "Trasporti Pubblici Luganesi SA",
			"96": "Aargau Verkehr AG",
			"97": "Transports Vallée de Joux-Yverdon-Ste-Croix",
			"9999": "Diverse INFO"
		};
	})))();
}

export { operators as a, init_ga_data as i, operator_names_default as n, source as o, edition as r, until as s, init_operator_names as t };