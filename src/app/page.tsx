import Image from "next/image";

export default function Home() {
	return (
		<div className="container">
			<div className="grid lg:grid-cols-5 md:grid-cols-4 md:gap-4 grid-cols-2 sm:grid-cols-3 gap-3">
				{Array.from({ length: 103 }, (_, i) => (
					<div
						key={i}
						className="
						w-[145px]
						h-[250px]
						bg-white
						rounded-[15px]
						cursor-pointer
                        transition-transform
                        duration-300
                        hover:scale-105
                        p-3"
					>
						<Image width="400" height="700" src={"https://images.rawpixel.com/image_800/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHUyMzMxNjM2LWltYWdlLWt3dnk3dzV3LmpwZw.jpg"} alt="" className="aspect-[2.8/4] object-cover" />
						<div className="text-sm text-center border-t-1 border-dashed mt-2">
							<span className="font-bold w-full">
								hello abc abc abc
								{/* <marquee scrollamount="2" scrolldelay="50" className="w-full">hello</marquee> */}
							</span>
							<br />
							<span>2025</span>
						</div>
					</div>
				))}

			</div>
		</div>
	);
}
