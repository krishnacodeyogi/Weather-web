// -----------------------------------------------------------------------------
//  indianCities — a curated list of Indian cities for the search auto-suggest.
//
//  Grouped by region for readability. The exported `indianCities` is a single
//  de-duplicated, alphabetically-sorted array. This list is a UX convenience
//  only; the backend geocoder still accepts any free-text city, so cities not
//  listed here remain searchable.
// -----------------------------------------------------------------------------

// North India (Delhi NCR, Punjab, Haryana, Chandigarh, HP, J&K, Rajasthan, Uttarakhand)
const NORTH = [
  'Delhi', 'New Delhi', 'Gurugram', 'Faridabad',
  'Chandigarh', 'Mohali', 'Panchkula', 'Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala',
  'Bathinda', 'Shimla', 'Dharamshala', 'Manali', 'Solan', 'Jammu', 'Srinagar', 'Leh',
  'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara',
  'Dehradun', 'Haridwar', 'Rishikesh', 'Roorkee', 'Haldwani', 'Nainital',
];

// Uttar Pradesh (Tier-1/2/3 + major district towns)
const UTTAR_PRADESH = [
  'Lucknow', 'Kanpur', 'Agra', 'Varanasi', 'Prayagraj', 'Ghaziabad', 'Noida',
  'Greater Noida', 'Meerut', 'Bareilly', 'Aligarh', 'Moradabad', 'Saharanpur',
  'Gorakhpur', 'Mathura', 'Jhansi', 'Ayodhya', 'Firozabad', 'Muzaffarnagar',
  'Etawah', 'Shahjahanpur', 'Rampur', 'Mau', 'Farrukhabad', 'Hapur', 'Amroha',
  'Mirzapur', 'Bulandshahr', 'Sambhal', 'Hardoi', 'Fatehpur', 'Raebareli',
  'Sitapur', 'Unnao', 'Sultanpur', 'Bahraich', 'Lakhimpur', 'Banda', 'Jaunpur',
  'Ghazipur', 'Ballia', 'Azamgarh', 'Deoria', 'Basti', 'Pratapgarh', 'Barabanki',
  'Gonda', 'Bijnor', 'Pilibhit', 'Kasganj', 'Etah', 'Mainpuri', 'Budaun',
  'Baghpat', 'Modinagar', 'Loni', 'Khurja', 'Orai', 'Akbarpur', 'Sikandrabad',
  'Shamli', 'Hathras', 'Kaushambi', 'Chandausi', 'Maharajganj', 'Lalitpur',
];

// South India
const SOUTH = [
  'Bengaluru', 'Bangalore', 'Mysuru', 'Mysore', 'Mangaluru', 'Hubballi', 'Belagavi',
  'Davangere', 'Ballari', 'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli',
  'Salem', 'Tirunelveli', 'Vellore', 'Erode', 'Thoothukudi', 'Hyderabad', 'Secunderabad',
  'Warangal', 'Nizamabad', 'Karimnagar', 'Visakhapatnam', 'Vijayawada', 'Guntur',
  'Nellore', 'Tirupati', 'Rajahmundry', 'Kakinada', 'Kurnool', 'Kochi', 'Cochin',
  'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur', 'Alappuzha',
  'Puducherry', 'Pondicherry',
];

// East India
const EAST = [
  'Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Darjeeling', 'Kharagpur',
  'Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Ranchi', 'Jamshedpur',
  'Dhanbad', 'Bokaro', 'Hazaribagh', 'Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri',
  'Sambalpur', 'Berhampur',
];

// West India
const WEST = [
  'Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad',
  'Solapur', 'Kolhapur', 'Amravati', 'Nanded', 'Sangli', 'Ahmedabad', 'Surat',
  'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Junagadh', 'Anand',
  'Panaji', 'Vasco da Gama', 'Margao',
];

// Central India
const CENTRAL = [
  'Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Ratlam', 'Rewa',
  'Satna', 'Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg',
];

// North-East India
const NORTH_EAST = [
  'Guwahati', 'Dispur', 'Silchar', 'Dibrugarh', 'Jorhat', 'Shillong', 'Imphal',
  'Agartala', 'Aizawl', 'Kohima', 'Dimapur', 'Itanagar', 'Gangtok', 'Tezpur',
];

// Single source of truth: merge regions, drop duplicates, sort A→Z.
export const indianCities = [
  ...new Set([
    ...NORTH,
    ...UTTAR_PRADESH,
    ...SOUTH,
    ...EAST,
    ...WEST,
    ...CENTRAL,
    ...NORTH_EAST,
  ]),
].sort((a, b) => a.localeCompare(b));
