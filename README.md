# 🌲 Wildfire RAG: IoT Wildfire Monitoring and Alert System

An ESP32 wildfire telemetry dashboard and RAG assistant powered by **Next.js 16 App Router**, **ChromaDB**, and the **Gemini API**.

---

## 🏛 System Architecture

```
ESP32
  ↓ JSON POST /api/risk-index
MongoDB latest-payload record
  ├─ Dashboard: one live node
  └─ Chat API (/api/chat)
       ├─ Latest ESP32 payload
       ├─ ChromaDB component and emergency knowledge
       └─ Gemini API response
```

---

## 🚀 Key Features

1. **LoRa Sensor Ingestion & Validation** (`POST /api/sensors/data`):
   - Ingests environmental telemetry: temperature, humidity, MQ-2 smoke, gas concentration, optical flame detection, barometric pressure, battery voltage, and RSSI.
   - Comprehensive input validation.
2. **Deterministic Wildfire Risk Scoring Engine** (`lib/riskAnalysis.ts`):
   - Multi-parameter weighted algorithm evaluating temperature, humidity, smoke, gas, and flame detection into risk scores (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`).
   - *Disclaimer:* Prototype risk-scoring algorithm.
3. **MongoDB + Mongoose Data Models**:
   - `SensorNode`: Sensor node registry, status, battery, geographic location.
   - `SensorReading`: Raw telemetry with compound indexes on `{ deviceId: 1, timestamp: -1 }`.
   - `FireIncident`: Real-time and historical fire incidents.
   - `Alert`: Triggered threat alerts with acknowledgment lifecycle.
   - `KnowledgeDocument`: Hardware specifications and wildfire behavior rules.
4. **Vector Memory & RAG Retrieval** (`lib/chroma.ts`, `lib/rag.ts`):
   - ChromaDB stores component, telemetry-interpretation, and emergency-response knowledge.
   - Gemini `gemini-3.8-flash` generates grounded responses; direct single-field questions return only that reading.
   - Live telemetry comes from the latest ESP32 payload; ChromaDB provides general knowledge.
5. **Single-Node Live Dashboard** (`/dashboard`):
   - Displays the latest temperature, humidity, raw smoke, flame, and device-reported risk values.
   - Receives updates from `/api/risk-index`.
6. **RAG Chatbot** (`/chat`):
   - Answers live telemetry questions from the latest ESP32 payload.
   - Retrieves component and emergency-response guidance from ChromaDB with source citations.

---

## 🛠 Tech Stack

- **Framework:** Next.js 16+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS (Dark Ops Theme)
- **Database:** MongoDB via Mongoose
- **Vector Database:** ChromaDB
- **AI & Embeddings:** `@google/genai` (Gemini 3.8 Flash and embeddings)
- **Visualization:** Recharts & Lucide Icons

---

## ⚙️ Environment Configuration

Create a `.env.local` file in the root directory:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/wildfire_rag
GEMINI_API_KEY=your_gemini_api_key_here
CHROMA_URL=http://localhost:8000
```

---

## 📦 Installation & Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Seed component, telemetry, and emergency-response knowledge into MongoDB & ChromaDB:**
   ```bash
   npm run seed-knowledge
   ```

3. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📡 ESP32 Telemetry Integration

### Current risk-index payload

The ESP32 (or its gateway) sends device-reported readings to:

```http
POST /api/risk-index
Content-Type: application/json
```

Required JSON fields are `temperature` (°C), `humidity` (relative humidity percent), `smokeRaw` (raw device value), `flameDetected` (Boolean), `riskScore` (0-100), and `riskLevel` (`LOW`, `MODERATE`, `HIGH`, `VERY_HIGH`, or `CRITICAL`). `GET /api/risk-index` returns the latest accepted payload for the dashboard and chatbot.

The latest payload is stored as a single MongoDB record so API requests handled by different server workers can read the same latest data.

### Legacy database-backed ingestion payload

The separate legacy sensor-ingestion endpoint remains available for database-backed readings:

```http
POST /api/sensors/data
Content-Type: application/json
```

```json
{
  "deviceId": "NODE-001",
  "timestamp": "2026-09-30T09:30:00Z",
  "location": {
    "latitude": 26.1445,
    "longitude": 91.7362
  },
  "temperature": 42.7,
  "humidity": 18.4,
  "smokeLevel": 735,
  "gasLevel": 612,
  "flameDetected": false,
  "pressure": 1007.4,
  "airQuality": 168,
  "batteryVoltage": 8.7,
  "signalStrength": -72
}
```

### Critical Event Example:

```json
{
  "deviceId": "NODE-003",
  "timestamp": "2026-09-30T09:32:00Z",
  "location": {
    "latitude": 26.1492,
    "longitude": 91.7483
  },
  "temperature": 49.6,
  "humidity": 11.7,
  "smokeLevel": 942,
  "gasLevel": 781,
  "flameDetected": true,
  "pressure": 1004.8,
  "airQuality": 287,
  "batteryVoltage": 8.4,
  "signalStrength": -81
}
```

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/risk-index` | Accept the latest ESP32 payload and notify live listeners |
| `GET` | `/api/risk-index` | Return the latest accepted ESP32 payload |
| `POST` | `/api/sensors/data` | Ingest and validate LoRa sensor readings, compute risk, create alerts, vectorize to ChromaDB |
| `GET` | `/api/sensors` | List all registered sensor nodes |
| `GET` | `/api/sensors/latest` | Retrieve latest reading for each sensor node |
| `GET` | `/api/sensors/[deviceId]` | Get details and latest telemetry for a specific node |
| `GET` | `/api/sensors/[deviceId]/readings` | Get historical sensor readings for a specific device |
| `GET` | `/api/alerts` | Get active alerts (`?acknowledged=false`) |
| `PATCH` | `/api/alerts` | Acknowledge alert |
| `GET` | `/api/incidents` | List fire incidents |
| `POST` | `/api/chat` | Answer using the latest risk-index payload and ChromaDB knowledge with Gemini |
| `GET` | `/api/dashboard/stats` | KPI summary metrics for dashboard |
| `GET` | `/api/dashboard/chart-data` | Time-series telemetry points for Recharts |
| `GET` | `/api/events` | Real-time Server-Sent Events (SSE) telemetry stream |

---

## 🛡 Verification & Testing

Compile and check types:
```bash
npm run build
```
