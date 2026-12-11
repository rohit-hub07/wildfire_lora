import dotenv from "dotenv";
dotenv.config();

import { connectToDatabase } from "../lib/mongodb";
import { KnowledgeDocument } from "../models/KnowledgeDocument";
import {
  addDocumentToVectorStore,
  getOrCreateChromaCollection,
  KNOWLEDGE_COLLECTION_NAME,
} from "../lib/chroma";

const KNOWLEDGE_ITEMS = [
  {
    title: "ESP32 Wildfire Node Components and Data Flow",
    category: "Components",
    source: "Wildfire RAG Project Guide",
    content: `The live dashboard receives one ESP32 payload at POST /api/risk-index. The application fields are temperature in degrees Celsius, humidity as a percentage, smokeRaw as a raw device value, flameDetected as a Boolean, and the device-reported riskScore and riskLevel.

The project's earlier hardware notes describe an ESP32 controller, a DHT22 temperature/humidity sensor, an MQ-2 smoke/gas sensor, an infrared flame detector, and LoRa communication. These model names are not verified by the current API payload; confirm the actual board, sensor models, wiring, radio, and firmware against the device bill of materials before maintenance. The backend does not expose pin assignments or sensor calibration.

The application does not convert smokeRaw to ppm or recalculate the ESP32's risk score. Treat riskScore and riskLevel as values reported by the device, not as independently validated fire predictions.`,
  },
  {
    title: "Interpreting ESP32 Temperature and Humidity",
    category: "Telemetry",
    source: "Wildfire RAG Project Guide",
    content: `The ESP32 payload's temperature is reported in degrees Celsius and humidity is relative humidity in percent. A humidity reading such as 73.7% describes the current relative humidity reported by the sensor; it does not identify why humidity is high.

Relative humidity can rise when air contains more moisture or when air temperature falls. Recent rain, nearby water, local air movement, sensor placement, and calibration can affect a reading. A single payload cannot distinguish these causes; compare repeat readings and local weather observations. Higher humidity alone does not confirm or rule out a wildfire. Do not infer the device's risk score from temperature or humidity; use its reported riskScore and riskLevel.`,
  },
  {
    title: "Understanding the Raw Smoke Reading",
    category: "Telemetry",
    source: "Wildfire RAG Project Guide",
    content: `The risk-index API field smokeRaw is a raw numeric value supplied by ESP32 firmware. The current API does not specify the smoke sensor model, ADC range, calibration curve, units, or a validated threshold. Do not describe this value as ppm or use a universal threshold unless the firmware and sensor documentation provide that conversion.

A value of zero means the device sent zero for this field; by itself it does not prove that the air is smoke-free or that a fire is absent. Treat smokeRaw as one telemetry input and follow local emergency procedures when smoke, flame, official warnings, or other credible evidence is present.`,
  },
  {
    title: "Flame Detector Payload Meaning and Limits",
    category: "Components",
    source: "Wildfire RAG Project Guide",
    content: `flameDetected is a Boolean reported by the ESP32 firmware. true means the device reported a flame detection; false means it did not report detection at that time. The API does not identify the detector model, field of view, range, mounting, or calibration. A false value is not proof that no fire exists, and a sensor alert should be assessed under the site's emergency procedure without approaching a suspected fire.`,
  },
  {
    title: "Emergency Actions for Suspected Wildfire",
    category: "Emergency Response",
    source: "Wildfire RAG Safety Guide",
    content: `Protect people first. A sensor reading is an alerting aid, not confirmation that an area is safe. If there is visible fire or smoke, an official warning, or another credible sign of immediate danger, contact local emergency services or the responsible ranger/control room and follow the local emergency plan and authorities' instructions.

Warn people at risk and evacuate promptly using official routes when directed or when conditions are unsafe. Move away from fire and smoke; do not enter a fire area or approach the sensor to verify an alert. Do not attempt to suppress a wildfire unless you are trained, authorized, and equipped to do so. Share the latest payload, its received time, and the known location with responders when available. Do not re-enter an evacuated area until authorities give an all-clear.

For a high riskScore, CRITICAL riskLevel, or flameDetected=true without visible fire, promptly notify the designated incident contact and use the site's verification and escalation procedure from a safe location. Do not dismiss an alert solely because another field is zero or flameDetected is false.`,
  },
  {
    title: "Risk-Index API and Live Chatbot Data",
    category: "System Operation",
    source: "Wildfire RAG Project Guide",
    content: `POST /api/risk-index accepts the current ESP32 payload containing temperature, humidity, smokeRaw, flameDetected, riskScore, and riskLevel. The dashboard and RAG chatbot use the latest accepted payload for live readings. The chatbot uses ChromaDB knowledge documents for component explanations and general safety guidance.

The API keeps the latest payload in process memory; it is lost when the server restarts and may not be shared across multiple server instances. The payload does not include historical readings, sensor calibration, battery state, location, or device identity unless those are added to the API contract.`,
  },
];

async function seedKnowledge() {
  console.log("Seeding project component and emergency knowledge into MongoDB and ChromaDB...");
  await connectToDatabase();

  const vectorStore = await getOrCreateChromaCollection(KNOWLEDGE_COLLECTION_NAME);
  if (vectorStore.type !== "chroma") {
    throw new Error("ChromaDB is unavailable; knowledge was not seeded.");
  }

  const previousDocuments = await KnowledgeDocument.find().select("_id").lean();
  const previousVectorIds = previousDocuments.map(
    (document) => `kb_${document._id.toString()}`,
  );
  if (previousVectorIds.length > 0) {
    await vectorStore.collection.delete({ ids: previousVectorIds });
  }

  await KnowledgeDocument.deleteMany({});

  for (const item of KNOWLEDGE_ITEMS) {
    const doc = await KnowledgeDocument.create(item);
    const vectorId = `kb_${doc._id.toString()}`;
    const textToEmbed = `Title: ${item.title}\nCategory: ${item.category}\nSource: ${item.source}\nContent:\n${item.content}`;
    const metadata = {
      title: item.title,
      category: item.category,
      source: item.source,
      docId: doc._id.toString(),
    };

    await addDocumentToVectorStore(
      KNOWLEDGE_COLLECTION_NAME,
      vectorId,
      textToEmbed,
      metadata,
    );
    console.log(`Indexed: ${item.title}`);
  }

  console.log(`Knowledge Base seeding completed. Total documents: ${KNOWLEDGE_ITEMS.length}`);
  process.exit(0);
}

seedKnowledge().catch((error) => {
  console.error("Error seeding knowledge base:", error);
  process.exit(1);
});

