// One-off migration (2026-12-18): standardize Alternative Numbers remarks
// for the 44 not-yet-pushed, successfully-found (non-DNC) leads into the
// user's required format:
//   @{Contact Owner} Number Updated: {alternate number}
//   Alternative Contact Found: {source/detail}
//   @Umer Faraz @Khawaja Muhammad Yussaf
// Contact Owner names were not populated in our local Lead.contactOwner
// field for these leads (export gap), so they were looked up directly from
// HubSpot's hubspot_owner_id property and resolved via search_owners.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// hubspotRecordId -> HubSpot owner display name (resolved via HubSpot MCP)
const OWNER_BY_RECORD_ID = {
  "269920188233": "Abe Sinclair",
  "269728554884": "Abe Sinclair",
  "269671693726": "Alex Kross",
  "269645208155": "Thomas Miller",
  "269510517337": "Eric Collins",
  "269326701115": "Thomas Miller",
  "269291848276": "Hannah Cole",
  "269290639693": "Jade Cole",
  "269282529808": "Eric Collins",
  "269276984706": "James Taylor",
  "269184683170": "Hunter wade",
  "268627057480": "Thomas Miller",
  "268535544213": "Hannah Cole",
  "268264461400": "Hannah Cole",
  "268246671437": "Vanessa Sterling",
  "268214695209": "Nancy Brown",
  "268125760623": "\u200EGeorge Miller",
  "268123762237": "Abe Sinclair",
  "268105185039": "Oliver Brown",
  "268092150399": "Hank Smith",
  "267963276666": "Emily Taylor",
  "267891989908": "Percis Patric",
  "267458466742": "James Taylor",
  "267386794351": "Abe Sinclair",
  "267193215791": "James Taylor",
  "267161941927": "Alex Kross",
  "267100536386": "Hunter wade",
  "267101075807": "\u200EGeorge Miller",
  "267031189686": "Megan Lewis",
  "267024214928": "adrian ross",
  "266999671421": "James Taylor",
  "266925472841": "Hunter wade",
  "266857150596": "James Taylor",
  "266832100892": "Alex Kross",
  "266802374745": "\u200EGeorge Miller",
  "266595640842": "Jade Cole",
  "266576998489": "Jade Cole",
  "266448947361": "Craig Rodgers",
  "253456865178": "Thomas Miller",
  "244506152296": "Thomas Miller",
  "224791237140": "John Reed",
  "210404228996": "Percis Patric",
  "127686551386": "Nancy Brown",
  "71156942995": "Jade Cole",
};

function sourceDetail(source, researchRemark) {
  if (source === "Apollo") return "Apollo waterfall phone enrichment";
  if (source === "GetLeads") return "GetLeads contact lookup";
  return researchRemark || source;
}

async function main() {
  const rows = await prisma.alternateNumber.findMany({
    where: {
      notePushed: false,
      verificationStatus: {
        in: ["Found via Apollo (unverified by human)", "Found via GetLeads (unverified by human)"],
      },
    },
    include: { lead: { select: { hubspotRecordId: true } } },
  });

  let updated = 0;
  let missingOwner = 0;
  for (const r of rows) {
    const owner = OWNER_BY_RECORD_ID[r.lead.hubspotRecordId];
    if (!owner) {
      missingOwner++;
      continue;
    }
    const remark = `@${owner} Number Updated: ${r.alternateNumber}\nAlternative Contact Found: ${sourceDetail(r.source, r.researchRemark)}\n@Umer Faraz @Khawaja Muhammad Yussaf`;
    await prisma.alternateNumber.update({
      where: { id: r.id },
      data: { researchRemark: remark },
    });
    updated++;
  }
  console.log("Updated remarks:", updated);
  console.log("Missing owner mapping (left unchanged):", missingOwner);
  await prisma.$disconnect();
}
main();
