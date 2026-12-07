from datetime import datetime
from typing import Optional
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app=FastAPI(title="WoundTrack Edge AI API",version="1.0.0")
app.add_middleware(CORSMiddleware,allow_origins=["*"],allow_credentials=True,allow_methods=["*"],allow_headers=["*"])

DEMO=[
{"id":"OBS-001","date":"2026-09-01","area":10.8,"temp":33.9,"distance":118,"par":0,"state":"NORMAL"},
{"id":"OBS-002","date":"2026-09-08","area":9.9,"temp":33.5,"distance":119,"par":8.3,"state":"NORMAL"},
{"id":"OBS-003","date":"2026-09-15","area":8.7,"temp":33.2,"distance":120,"par":19.4,"state":"NORMAL"},
{"id":"OBS-004","date":"2026-09-22","area":7.9,"temp":33.0,"distance":120,"par":26.9,"state":"NORMAL"},
{"id":"OBS-005","date":"2026-09-29","area":7.2,"temp":32.8,"distance":121,"par":33.3,"state":"WATCH"}]

class Observation(BaseModel):
    patient_id:str
    wound_id:str
    area_cm2:float
    temperature_c:float
    distance_mm:float
    quality:float=.95
    note:Optional[str]=None

@app.get("/api/health")
def health(): return {"status":"ok","service":"WoundTrack Edge AI"}

@app.get("/api/observations")
def observations(): return {"items":DEMO}

@app.post("/api/observations")
def create_observation(obs:Observation):
    baseline=10.8
    par=round(((baseline-obs.area_cm2)/baseline)*100,1)
    return {"id":f"OBS-{len(DEMO)+1:03d}","area":obs.area_cm2,"par":par,
            "state":"NORMAL" if obs.area_cm2<=baseline else "REVIEW",
            "created_at":datetime.utcnow().isoformat()}

@app.post("/api/analyze")
async def analyze(file:UploadFile=File(...)):
    return {"filename":file.filename,"segmentation":{"status":"prototype","confidence":.91,"estimated_area_cm2":7.2},
            "thermal":{"mean_c":32.8,"peak_c":34.1},"geometry":{"distance_mm":121},
            "monitoring_state":"WATCH",
            "message":"Prototype result. Use trained models and calibrated sensors for real measurements."}
