import { Link } from 'react-router-dom'
import { LOCAL_VEHICLE_TYPES } from './helpers'
import './passenger-ui.css'

/**
 * Category boxes on the Local Vehicle page. Each opens Local Vehicle for that type; one type is
 * always open (Toto/Auto first), since each has its own "Book my ..." sign-up box.
 */
export function LocalVehicleTypes({ active = '', replace = false }) {
  return (
    <nav className="px-lv-types" aria-label="Local vehicle types">
      {LOCAL_VEHICLE_TYPES.map((t) => {
        const on = active === t.value
        return (
          <Link
            key={t.value}
            to={`/local-cars?type=${t.value}`}
            replace={replace}
            className={`px-lv-type ${on ? 'active' : ''}`}
            aria-current={on ? 'true' : undefined}
          >
            <span className="px-lv-emoji" aria-hidden="true">
              {t.emoji}
            </span>
            <span>{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
