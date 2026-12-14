import { img } from '../../helpers/url.js';

// Thông tin sự kiện: hàng 2 logo, bên dưới là 2 dòng chữ (quản lý ở trang quản trị > Thông tin sự kiện)
export default function EventHeader({ logo1, logo2, title1, title2 }) {
  if (!logo1 && !logo2 && !title1 && !title2) return null;
  return (
    <div className="evhead">
      {(logo1 || logo2) && (
        <div className="evlogos">
          {logo1 && <img src={img(logo1)} alt="" />}
          {logo2 && <img src={img(logo2)} alt="" />}
        </div>
      )}
      {(title1 || title2) && (
        <div className="evtitles">
          {title1 && <div className="evt">{title1}</div>}
          {title2 && <div className="evt">{title2}</div>}
        </div>
      )}
    </div>
  );
}
