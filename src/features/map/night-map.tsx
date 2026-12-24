import { Map, type MapRef } from '@notion-kit/map'
import { LngLat, setWorkerUrl } from 'maplibre-gl'
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import {
  type ReactNode,
  type Ref,
  useImperativeHandle,
  useLayoutEffect,
  useState,
} from 'react'

import '@/features/map/map.css'
import { nightStyle, taipei } from '@/features/map/night'
import { textures } from '@/features/map/textures'

setWorkerUrl(worker)
const styles = { dark: nightStyle }
export function NightMap({
  ref,
  shot,
  children,
  restrictToTaiwan = true,
}: {
  ref?: Ref<MapRef>
  children?: ReactNode
  restrictToTaiwan?: boolean
  shot?: typeof taipei
}) {
  const [map, setMap] = useState<MapRef | null>(null)
  useImperativeHandle(ref, () => map!, [map])
  useLayoutEffect(() => {
    if (!map) return
    if (shot) {
      const hide = () =>
        map.setLayoutProperty('landmarks', 'visibility', 'none')
      if (map.getLayer('landmarks')) hide()
      else map.once('load', hide)
    }
    map.setMissingStyleImageResolver((id) => {
      if (Object.hasOwn(textures, id) && !map.hasImage(id)) {
        map.addImage(id, textures[id as keyof typeof textures](), {
          pixelRatio: 2,
        })
      }
    })
    return () => {
      map.setMissingStyleImageResolver(null)
    }
  }, [map, shot])
  return (
    <Map
      ref={setMap}
      theme="dark"
      styles={styles}
      {...(shot ? { ...shot, maxTileCacheSize: 256, fadeDuration: 0 } : taipei)}
      interactive={!shot}
      minZoom={5}
      transformCameraUpdate={
        !restrictToTaiwan
          ? undefined
          : ({ center }) => ({
              center: new LngLat(
                Math.min(122.3, Math.max(118, center.lng)),
                Math.min(26.5, Math.max(21.6, center.lat)),
              ),
            })
      }
      maxPitch={70}
      attributionControl={{ compact: !shot }}
    >
      {children}
    </Map>
  )
}
