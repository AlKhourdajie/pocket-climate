# Credits

The cards rest on the work of the people and institutions named here. Please cite them when you use the numbers.

## Data

| Quantity | Provider and dataset | Reference | Terms |
|---|---|---|---|
| Air temperature, sea surface | ECMWF and the Copernicus Climate Change Service (C3S), ERA5 through [Climate Pulse](https://pulse.climate.copernicus.eu) | [1], [2], [3] | CC BY 4.0 |
| Human-caused warming, ocean heat, sea level, methane, CO₂ of earlier years | Indicators of Global Climate Change (IGCC), [data repository](https://github.com/ClimateIndicator/data) | [4] | CC BY 4.0 |
| ENSO index and outlook, sea surface of the Niño regions, trade winds, warm water, rain clouds, pressure | NOAA Climate Prediction Center, [indices](https://www.cpc.ncep.noaa.gov/data/indices/) and [RONI outlook](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/outlook/) | [5], [6], [7], [8] | US government data, free to use with credit |
| CO₂ | NOAA Global Monitoring Laboratory, [global trends](https://gml.noaa.gov/ccgg/trends/gl_trend.html) | [9] | US government data, free to use with credit |
| Sea ice | National Snow and Ice Data Center (NSIDC), Sea Ice Index | [10] | Free to use with citation |
| Ocean pH | Copernicus Marine Service | [11] | Published values, cited |
| Glaciers | World Glacier Monitoring Service (WGMS) through the [C3S indicator](https://climate.copernicus.eu/climate-indicators/glaciers) | [12], [13] | Published values, cited |
| Ice sheets | IMBIE, with the annual series of the [C3S indicator](https://climate.copernicus.eu/climate-indicators/ice-sheets) | [14] | Paper CC BY 4.0 |
| CO₂ benchmark | Illustrative mitigation pathways of IPCC AR6 WGIII, with the growth rates given by the [Met Office](https://www.metoffice.gov.uk/research/climate/seasonal-to-decadal/long-range/forecasts/co2-forecast-for-2025) | [15], [16] | Published values, cited |

The numbers on the cards are worked out from these sources, as described in [METHODS.md](METHODS.md). The air temperature and sea surface numbers contain modified Copernicus Climate Change Service information 2026. Neither the European Commission nor ECMWF is responsible for any use of the Copernicus information. The providers have not reviewed or endorsed the cards.

## References

1. Hersbach, H. et al. (2020). The ERA5 global reanalysis. *Quarterly Journal of the Royal Meteorological Society*, 146, 1999–2049. https://doi.org/10.1002/qj.3803
2. Copernicus Climate Change Service (2018). ERA5 hourly data on single levels from 1940 to present. https://doi.org/10.24381/cds.adbb2d47
3. Copernicus Climate Change Service (2019). ERA5 monthly averaged data on single levels from 1940 to present. https://doi.org/10.24381/cds.f17050d7
4. Forster, P. M. et al. (2026). Indicators of Global Climate Change 2025: annual update of key indicators of the state of the climate system and human influence. *Earth System Science Data*, 18, 3889–3933. https://doi.org/10.5194/essd-18-3889-2026
5. L'Heureux, M. L. et al. (2024). A relative sea surface temperature index for classifying ENSO events in a changing climate. *Journal of Climate*, 37, 1197–1211. https://doi.org/10.1175/JCLI-D-23-0406.1
6. van Oldenborgh, G. J. et al. (2021). Defining El Niño indices in a warming climate. *Environmental Research Letters*, 16, 044003. https://doi.org/10.1088/1748-9326/abe9ed
7. Huang, B. et al. (2025). Extended Reconstructed Sea Surface Temperature, version 6 (ERSSTv6). Part I: an artificial neural network approach. *Journal of Climate*, 38, 1105–1121. https://doi.org/10.1175/JCLI-D-23-0707.1
8. Huang, B. et al. (2021). Improvements of the Daily Optimum Interpolation Sea Surface Temperature (DOISST) version 2.1. *Journal of Climate*, 34, 2923–2939. https://doi.org/10.1175/JCLI-D-20-0166.1
9. Lan, X., Tans, P., Thoning, K. and NOAA Global Monitoring Laboratory (2023). Trends in globally-averaged CO2 determined from NOAA Global Monitoring Laboratory measurements. https://doi.org/10.15138/9N0H-ZH07
10. Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. and Stafford, T. (2025). Sea Ice Index, version 4. National Snow and Ice Data Center. https://doi.org/10.7265/a98x-0f50
11. Copernicus Marine Service (2020). Global Ocean acidification: mean sea water pH time series and trend from Multi-Observations Reprocessing. https://doi.org/10.48670/moi-00224
12. World Glacier Monitoring Service (2026). Fluctuations of Glaciers Database. https://doi.org/10.5904/wgms-fog-2026-02-10
13. Dussaillant, I. et al. (2025). Annual mass change of the world's glaciers from 1976 to 2024 by temporal downscaling of satellite data with in situ observations. *Earth System Science Data*, 17, 1977–2006. https://doi.org/10.5194/essd-17-1977-2025
14. Otosaka, I. N. et al. (2026). Mass balance of the Greenland and Antarctic ice sheets from the 1970s to 2023. *Scientific Data*, 13, 1301. https://doi.org/10.1038/s41597-026-08088-0
15. IPCC (2022). Mitigation pathways compatible with long-term goals. In *Climate Change 2022: Mitigation of Climate Change*, Chapter 3. https://doi.org/10.1017/9781009157926.005
16. Byers, E. et al. (2022). AR6 Scenarios Database. https://doi.org/10.5281/zenodo.5886911

The explanations on Climate Daily also draw on IPCC (2021), *Climate Change 2021: The Physical Science Basis*, https://doi.org/10.1017/9781009157896. Those on ENSO Story also draw on the World Meteorological Organization, [El Niño and La Niña](https://wmo.int/themes/el-nino-la-nina-phenomena), Meinen and McPhaden (2000), https://doi.org/10.1175/1520-0442(2000)013%3C3551:OOWWVC%3E2.0.CO;2, and Trenberth et al. (2002), https://doi.org/10.1029/2000JD000298.

## Ideas and tools

- [Climate Dashboard](https://github.com/hausfath/climate-dashboard) by Zeke Hausfather (MIT licence), on whose approach to a compact daily view of the climate this project builds. The cards use their own code and read the data from the providers.
- [Climate Pulse](https://pulse.climate.copernicus.eu) by ECMWF, for the daily view of global temperature and the open data behind it.
- [Scriptable](https://scriptable.app) by Simon B. Støvring, the app that runs the Scriptable edition. Its symbols are Apple's SF Symbols.
- [Claude](https://claude.com) by Anthropic, with which the code was written. The Claude edition shows [Phosphor Icons](https://phosphoricons.com) (MIT licence).
- [Inter](https://rsms.me/inter/) by Rasmus Andersson (SIL Open Font License), the font of the pictures.
- [Zenodo](https://zenodo.org) by CERN, which keeps a copy of each release and gives it a DOI.

Is a credit missing or wrong? Please open an [issue](https://github.com/AlKhourdajie/pocket-climate/issues).
