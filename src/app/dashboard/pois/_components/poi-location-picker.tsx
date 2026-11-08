"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import {
    Layer,
    Map,
    type MapLayerMouseEvent,
    type MapRef,
    Marker,
    type MarkerDragEvent,
    NavigationControl,
    Source,
} from "@vis.gl/react-maplibre";
import type { Feature, Polygon } from "geojson";
import { LocateFixed, MapPin } from "lucide-react";
import { getVersion, setWorkerUrl } from "maplibre-gl";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

// MapLibre resolves its worker relative to its own module URL, which breaks once bundled.
// The worker is copied to /public on postinstall; the version query busts caches on upgrade.
setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const FOCUS_ZOOM = 16;

type PoiLocationPickerProps = {
    latitude: number;
    longitude: number;
    onChange: (latitude: number, longitude: number) => void;
    /** Geofence radius in meters, drawn as a circle around the marker. */
    radius?: number;
    /** When true, the map centers on (and moves the marker to) the user's current location on mount. */
    centerOnUserLocation?: boolean;
    invalid?: boolean;
    className?: string;
};

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/** Builds a GeoJSON polygon approximating a circle of `radius` meters around a point. */
const createCircle = (latitude: number, longitude: number, radius: number, steps = 64): Feature<Polygon> => {
    const earthRadius = 6371008.8;
    const latRad = (latitude * Math.PI) / 180;
    const angular = radius / earthRadius;
    const coordinates: [number, number][] = [];

    for (let i = 0; i <= steps; i++) {
        const bearing = (i / steps) * 2 * Math.PI;
        const lat = Math.asin(
            Math.sin(latRad) * Math.cos(angular) + Math.cos(latRad) * Math.sin(angular) * Math.cos(bearing),
        );
        const lng =
            (longitude * Math.PI) / 180 +
            Math.atan2(
                Math.sin(bearing) * Math.sin(angular) * Math.cos(latRad),
                Math.cos(angular) - Math.sin(latRad) * Math.sin(lat),
            );
        coordinates.push([(lng * 180) / Math.PI, (lat * 180) / Math.PI]);
    }

    return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [coordinates] } };
};

const PoiLocationPicker = ({
    latitude,
    longitude,
    onChange,
    radius,
    centerOnUserLocation = false,
    invalid,
    className,
}: PoiLocationPickerProps) => {
    const mapRef = useRef<MapRef>(null);
    const [isLocating, setIsLocating] = useState(centerOnUserLocation);
    const [locationError, setLocationError] = useState<string | null>(null);

    const flyTo = (lng: number, lat: number) =>
        mapRef.current?.flyTo({ center: [lng, lat], zoom: FOCUS_ZOOM, duration: 1200 });

    const setLocation = (lat: number, lng: number) => onChange(round(lat), round(lng));

    const locateUser = () => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            setLocationError("Geolocation is not supported by this browser.");
            return;
        }

        setIsLocating(true);
        setLocationError(null);
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude: lat, longitude: lng } = position.coords;
                setLocation(lat, lng);
                flyTo(lng, lat);
                setIsLocating(false);
            },
            error => {
                setLocationError(
                    error.code === error.PERMISSION_DENIED
                        ? "Location permission denied. Click on the map to pick a location."
                        : "Unable to get your current location. Click on the map to pick a location.",
                );
                setIsLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    };

    const handleLoad = () => {
        if (centerOnUserLocation) locateUser();
    };

    const handleMapClick = (event: MapLayerMouseEvent) => setLocation(event.lngLat.lat, event.lngLat.lng);

    const handleMarkerDragEnd = (event: MarkerDragEvent) => setLocation(event.lngLat.lat, event.lngLat.lng);

    const circle = radius && radius > 0 ? createCircle(latitude, longitude, radius) : null;

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <div
                className={cn(
                    "relative h-72 w-full overflow-hidden rounded-lg border",
                    invalid && "border-destructive ring-2 ring-destructive/20",
                )}
            >
                <Map
                    ref={mapRef}
                    initialViewState={{ latitude, longitude, zoom: FOCUS_ZOOM }}
                    mapStyle={MAP_STYLE}
                    style={{ width: "100%", height: "100%" }}
                    cursor="crosshair"
                    onLoad={handleLoad}
                    onClick={handleMapClick}
                >
                    <NavigationControl position="top-right" showCompass={false} />
                    {circle && (
                        <Source id="poi-geofence" type="geojson" data={circle}>
                            <Layer
                                id="poi-geofence-fill"
                                type="fill"
                                paint={{ "fill-color": "#2563eb", "fill-opacity": 0.15 }}
                            />
                            <Layer
                                id="poi-geofence-outline"
                                type="line"
                                paint={{ "line-color": "#2563eb", "line-width": 2 }}
                            />
                        </Source>
                    )}
                    <Marker
                        latitude={latitude}
                        longitude={longitude}
                        anchor="bottom"
                        draggable
                        onDragEnd={handleMarkerDragEnd}
                    >
                        <MapPin className="size-8 fill-primary text-primary-foreground drop-shadow-md" />
                    </Marker>
                </Map>
                {isLocating && (
                    <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 rounded-md bg-background/90 px-2 py-1 text-xs shadow">
                        <Spinner className="size-3" />
                        Finding your location...
                    </div>
                )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                    Click the map or drag the pin to set the location.{" "}
                    <span className="font-mono text-foreground">
                        {latitude.toFixed(6)}, {longitude.toFixed(6)}
                    </span>
                </span>
                <Button type="button" variant="outline" size="sm" onClick={locateUser} disabled={isLocating}>
                    {isLocating ? <Spinner data-icon="inline-start" /> : <LocateFixed data-icon="inline-start" />}
                    Use my location
                </Button>
            </div>
            {locationError && <span className="text-xs text-amber-600 dark:text-amber-400">{locationError}</span>}
        </div>
    );
};

export default PoiLocationPicker;
